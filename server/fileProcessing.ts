import * as fs from 'fs';
import * as path from 'path';
import { Buffer } from 'buffer';
import * as crypto from 'crypto';
import { pipeline } from '@xenova/transformers'; // 💡 假設你使用這個庫
//import * as pdfjs from 'pdfjs-dist/build/pdf.js'; 
//import * as pdfjsWorker from 'pdfjs-dist/legacy/build/pdf.worker.entry';
//import { PDFWorker } from 'pdfjs-dist/build/pdf.worker.js'; 
import { createRequire } from 'module';
import { pathToFileURL } from 'url'; // 👈 新增這個 import



// 創建一個 CommonJS 風格的 require 函式
const require = createRequire(import.meta.url); 


// DOCX 處理所需的函式庫 (用於 extractDocxText)
import mammoth from 'mammoth';

// 設定 worker
//pdfjs.GlobalWorkerOptions.workerSrc = path.resolve(__dirname, '../../node_modules/pdfjs-dist/build/pdf.worker.js'); 



// --- PDFJS Polyfills ---
// 🚨 修正 (1): 新增 DOMMatrix Polyfill
// 由於 pdfjs-dist 在 Node.js 環境中會報 DOMMatrix is not defined，我們需要手動提供它。
// 這段程式碼定義了一個簡單的 DOMMatrix 存根，以滿足 pdfjs-dist 的依賴。
if (typeof (global as any).DOMMatrix === 'undefined') {
    class DOMMatrixStub {
        constructor() {}
    }
    (global as any).DOMMatrix = DOMMatrixStub;
}
// -----------------------

// 🚨 修正 (2): 刪除所有頂層 pdfjs 導入/require，以避免與 tsx 的 await/require 衝突。
// 我們將在 extractPDFText 內部使用動態 import() 延遲載入。

// File processing utilities for resume analysis
export class FileProcessor {

      // 使用靜態屬性來緩存已載入的 pdfjs 模組，避免重複載入
    private static pdfjsModule: any = null;
  

  private static embeddingPipeline: any = null;

  // Initialize embedding model (only once)
  static async initializeEmbeddings() {
    if (!this.embeddingPipeline) {
      try {
        this.embeddingPipeline = await pipeline(
          'feature-extraction',
          'Xenova/all-MiniLM-L6-v2',
          { quantized: false }
        );
      } catch (error) {
        console.warn('Failed to load embedding model, using fallback:', error);
        this.embeddingPipeline = null;
      }
    }
    return this.embeddingPipeline;
  }

  // Extract text from different file formats
  static async extractTextFromFile(buffer: Buffer, filename: string): Promise<string> {
    const ext = path.extname(filename).toLowerCase();
    
    try {
      switch (ext) {
        case '.pdf':
          return await this.extractPDFText(buffer);
        case '.docx':
          return await this.extractDocxText(buffer);
        case '.doc':
          // For older .doc files, we'll try to process as docx (may work for some)
          return await this.extractDocxText(buffer);
        case '.txt':
          return this.extractPlainText(buffer);
        default:
          throw new Error(`Unsupported file format: ${ext}`);
      }
    } catch (error) {
      throw new Error(`Failed to extract text from ${filename}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

    /**
     * @description 從 PDF Buffer 中提取文字內容。
     * @param buffer 包含 PDF 檔案二進制數據的 Buffer 物件。
     * @returns 提取到的純文字內容。
     */
      private static async extractPDFText(buffer: Buffer): Promise<string> {
        console.log("PDF DEBUG: 使用 pdfjs-dist 解析 Buffer...");
        
        // 🚨 修正 (3): 使用動態 import() 延遲載入 pdfjs-dist
        if (!FileProcessor.pdfjsModule) {
            try {
                // 使用 .mjs 檔案作為標準的 ES Module 入口
                const module = await import('pdfjs-dist/build/pdf.mjs');
                FileProcessor.pdfjsModule = module;
                // 載入 PDF 模組

                // ⚠️ Node.js 環境需要設置 worker src
                // 修正: 使用 import.meta.resolve 替代 require.resolve
                // 這是 Node.js ESM 環境中獲取模組路徑的標準方法。
                // 必須使用 'file:' 協議，因為 workerSrc 預期的是 URL 或路徑。
                //const workerUrl = await import.meta.resolve('pdfjs-dist/build/pdf.worker.mjs');
                //const workerUrl = new URL('pdfjs-dist/build/pdf.worker.mjs', 'file://').href;
                //FileProcessor.pdfjsModule.GlobalWorkerOptions.workerSrc = workerUrl;
                // const workerPath = require.resolve('pdfjs-dist/build/pdf.worker.mjs'); 
                // FileProcessor.pdfjsModule.GlobalWorkerOptions.workerSrc = workerPath;   
                
                // 1. 使用 require.resolve 獲取絕對路徑 (路徑字串)
                const workerPathString = require.resolve('pdfjs-dist/build/pdf.worker.mjs');
                
                // 2. 🚨 關鍵修正：將絕對路徑字串轉換為 file:// URL 物件
                const workerUrl = pathToFileURL(workerPathString).href; // 將 URL 物件轉換回字串
                
                // 3. 設定 workerSrc
                FileProcessor.pdfjsModule.GlobalWorkerOptions.workerSrc = workerUrl;
            } catch (error) {
                 console.error("PDFJS MODULE LOAD ERROR:", error);
                 // 這裡將錯誤訊息修改為更精確地反映是 worker path 解決失敗
                 throw new Error(`Failed to load pdfjs-dist module or resolve worker path: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
        }

        const pdfjs = FileProcessor.pdfjsModule;
        
        let fullText = '';
        
        // 1. 將 Node.js Buffer 轉換為 pdf.js 所需的 Uint8Array 格式
        const pdfArray = new Uint8Array(buffer); // ✅ 已修正為使用 'buffer' 變數
        
        try {
            // 2. 載入 PDF 文件並等待其解析完成
            // 注意：我們必須透過 .promise 取得解析結果
            const pdfDocument = await pdfjs.getDocument({ data: pdfArray }).promise; 
            
            const numPages = pdfDocument.numPages;
            
            // 3. 遍歷每一頁並提取文字
            for (let i = 1; i <= numPages; i++) {
                const page = await pdfDocument.getPage(i);
                const textContent = await page.getTextContent();
                
                // 將每頁的文本內容合併
                const pageText = textContent.items
                    // 檢查 item 結構確保 str 存在，然後提取字串
                    .map(item => ('str' in item) ? item.str : '')
                    .join(' ');
                    
                fullText += pageText + '\n\n'; // 用換行符號分隔頁面
            }
            
            console.log(`PDF DEBUG: 成功提取 ${fullText.length} 個字元。`);
            return fullText.trim();
            
        } catch (error) {
            console.error("PDF PARSE ERROR:", error);
            throw new Error(`Failed to extract text using pdfjs-dist: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    

 /*    try {
      // Dynamic import to avoid test file loading issues
      const pdfParse = (await import('pdf-parse')).default;
      
      // 🚨 關鍵修正：使用 pdf-parse 直接處理傳入的 Buffer
      const data = await pdf(pdfBuffer);
      // 成功解析時，印出解析到的文字長度來確認
      console.log(`PDF DEBUG: Successfully extracted ${data.text.length} characters.`);

      //const data = await pdfParse(buffer);
      return this.cleanText(data.text);
    } catch (error) {
      // 如果解析失敗，將錯誤拋出，但不再嘗試讀取磁碟
      console.error("PDF PARSE ERROR:", error);
      throw new Error(`PDF parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } */
  //}

  // DOCX text extraction using mammoth
  private static async extractDocxText(buffer: Buffer): Promise<string> {
    const result = await mammoth.extractRawText({ buffer });
    return this.cleanText(result.value);
  }

  // Plain text extraction
  private static extractPlainText(buffer: Buffer): string {
    return this.cleanText(buffer.toString('utf-8'));
  }

  // Clean and normalize extracted text
  private static cleanText(text: string): string {
    return text
      .replace(/\r\n/g, '\n') // Normalize line endings
      .replace(/\n{3,}/g, '\n\n') // Remove excessive newlines
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }

  // Generate content hash for caching
  static generateContentHash(content: string): string {
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  // Extract skills and compress work experience
  static compressWorkExperience(text: string): string {
    // Simple compression algorithm - extract key information
    const lines = text.split('\n').filter(line => line.trim());
    const compressed: string[] = [];
    
    // Look for experience sections
    let currentSection = '';
    
    for (const line of lines) {
      const lowerLine = line.toLowerCase();
      
      // Identify section headers
      if (lowerLine.includes('experience') || 
          lowerLine.includes('employment') || 
          lowerLine.includes('work history')) {
        currentSection = 'experience';
        continue;
      }
      
      if (lowerLine.includes('education') || 
          lowerLine.includes('skills') || 
          lowerLine.includes('certifications')) {
        currentSection = lowerLine.includes('skills') ? 'skills' : 'other';
        continue;
      }
      
      // Extract key information from experience
      if (currentSection === 'experience') {
        // Look for job titles, companies, and key achievements
        if (this.isJobTitle(line) || this.isCompanyName(line) || this.isAchievement(line)) {
          compressed.push(line.trim());
        }
      } else if (currentSection === 'skills') {
        // Extract skill lists
        compressed.push(line.trim());
      }
    }
    
    return compressed.join(' | ').substring(0, 2000); // Limit to 2000 chars
  }

  // Helper methods for text analysis
  private static isJobTitle(line: string): boolean {
    const jobTitleKeywords = [
      'engineer', 'developer', 'manager', 'analyst', 'specialist', 'coordinator',
      'director', 'lead', 'senior', 'junior', 'associate', 'consultant'
    ];
    const lowerLine = line.toLowerCase();
    return jobTitleKeywords.some(keyword => lowerLine.includes(keyword));
  }

  private static isCompanyName(line: string): boolean {
    // Look for patterns that suggest company names
    return line.includes('Inc') || line.includes('LLC') || line.includes('Corp') || 
           line.includes('Ltd') || line.includes('Company') || line.includes('Technologies');
  }

  private static isAchievement(line: string): boolean {
    const achievementKeywords = [
      'achieved', 'improved', 'increased', 'developed', 'implemented', 'managed',
      'led', 'created', 'designed', 'optimized', 'reduced', 'enhanced'
    ];
    const lowerLine = line.toLowerCase();
    return achievementKeywords.some(keyword => lowerLine.includes(keyword));
  }

  // Generate text embeddings using local model
  static async generateEmbedding(text: string): Promise<number[]> {
    await this.initializeEmbeddings();
    
    if (!this.embeddingPipeline) {
      // Fallback: create a simple hash-based vector
      return this.createFallbackEmbedding(text);
    }
    
    try {
      // Truncate text to avoid model limits
      const truncatedText = text.substring(0, 512);
      const result = await this.embeddingPipeline(truncatedText, {
        pooling: 'mean',
        normalize: true,
      });
      
      // Convert to regular array
      return Array.from(result.data);
    } catch (error) {
      console.warn('Embedding generation failed, using fallback:', error);
      return this.createFallbackEmbedding(text);
    }
  }

  // Fallback embedding creation using simple hashing
  private static createFallbackEmbedding(text: string): number[] {
    const hash = crypto.createHash('sha256').update(text.toLowerCase()).digest();
    const embedding: number[] = [];
    
    // Create 384-dimensional vector (same as all-MiniLM-L6-v2)
    for (let i = 0; i < 384; i++) {
      const byteIndex = i % hash.length;
      const value = (hash[byteIndex] / 255) * 2 - 1; // Normalize to [-1, 1]
      embedding.push(value);
    }
    
    return embedding;
  }

  // Extract structured skills from text
  static extractSkills(text: string): { skills: string[]; categories: Record<string, string[]> } {
    const skillCategories: Record<string, string[]> = {
      technical: [],
      programming: [],
      tools: [],
      soft: [],
      certifications: []
    };

    // Technical skills patterns
    const technicalSkills = [
      // Programming languages
      'javascript', 'typescript', 'python', 'java', 'c#', 'c++', 'php', 'ruby', 'go', 'rust', 'swift',
      // Frameworks
      'react', 'angular', 'vue', 'node.js', 'express', 'django', 'flask', 'spring', 'laravel',
      // Databases
      'mysql', 'postgresql', 'mongodb', 'redis', 'sqlite', 'oracle', 'sql server',
      // Cloud & DevOps
      'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'gitlab', 'terraform',
      // Other technical
      'html', 'css', 'rest api', 'graphql', 'git', 'linux', 'windows', 'macos'
    ];

    // Tools and software
    const tools = [
      'excel', 'powerpoint', 'word', 'outlook', 'teams', 'slack', 'jira', 'confluence',
      'salesforce', 'sap', 'oracle', 'tableau', 'power bi', 'photoshop', 'illustrator'
    ];

    // Soft skills
    const softSkills = [
      'leadership', 'communication', 'teamwork', 'problem solving', 'analytical',
      'project management', 'time management', 'adaptability', 'creativity', 'collaboration'
    ];

    const lowerText = text.toLowerCase();
    
    // Extract technical skills
    technicalSkills.forEach(skill => {
      if (lowerText.includes(skill)) {
        skillCategories.technical.push(skill);
      }
    });

    // Extract tools
    tools.forEach(tool => {
      if (lowerText.includes(tool)) {
        skillCategories.tools.push(tool);
      }
    });

    // Extract soft skills
    softSkills.forEach(skill => {
      if (lowerText.includes(skill)) {
        skillCategories.soft.push(skill);
      }
    });

    // Look for certifications (usually in uppercase or have specific patterns)
    const certificationPattern = /\b[A-Z]{2,}(?:\s[A-Z]+)*\b/g;
    const certMatches = text.match(certificationPattern) || [];
    skillCategories.certifications = certMatches
      .filter(cert => cert.length > 2 && cert.length < 20)
      .slice(0, 10); // Limit certifications

    // Combine all skills
    const allSkills = [
      ...skillCategories.technical,
      ...skillCategories.tools,
      ...skillCategories.soft,
      ...skillCategories.certifications
    ];

    return {
      skills: allSkills,
      categories: skillCategories
    };
  }

  // Validate file format and size
  static validateFile(buffer: Buffer, filename: string, maxSizeMB = 10): void {
    const ext = path.extname(filename).toLowerCase();
    const supportedFormats = ['.pdf', '.docx', '.doc', '.txt'];
    
    if (!supportedFormats.includes(ext)) {
      throw new Error(`Unsupported file format: ${ext}. Supported formats: ${supportedFormats.join(', ')}`);
    }
    
    const sizeInMB = buffer.length / (1024 * 1024);
    if (sizeInMB > maxSizeMB) {
      throw new Error(`File too large: ${sizeInMB.toFixed(1)}MB. Maximum allowed: ${maxSizeMB}MB`);
    }
  }
}