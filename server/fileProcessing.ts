import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
// Import pdf-parse only when needed to avoid test file loading issues
import mammoth from 'mammoth';
import { pipeline } from '@xenova/transformers';

// File processing utilities for resume analysis
export class FileProcessor {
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

  // PDF text extraction using pdf-parse (dynamically imported)
  private static async extractPDFText(buffer: Buffer): Promise<string> {
    try {
      // Dynamic import to avoid test file loading issues
      const pdfParse = (await import('pdf-parse')).default;
      const data = await pdfParse(buffer);
      return this.cleanText(data.text);
    } catch (error) {
      throw new Error(`PDF parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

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