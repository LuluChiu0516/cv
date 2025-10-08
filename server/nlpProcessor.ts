// 🚨 步驟 2.1: 引入 AI 呼叫函式
// 假設您的 callGeminiAnalysis 和 AnalysisResult 接口來自 geminiUtils.ts
//import { callGeminiAnalysis, AnalysisResult } from './geminiUtils';
import { callGeminiAnalysis } from './geminiUtils'; 

import * as crypto from 'crypto';

// Simplified local NLP processing utilities to minimize AI API usage
export class NLPProcessor {

    // 必須確保 initialize 是靜態方法
    static initialize() { 
        // 這裡應該包含任何模型或資源的初始化邏輯
        console.log("NLPProcessor initialized (or checked for initialization).");
        // 如果它只是一個空的檢查函式，也可以
    }

  private static skillDatabase: Map<string, string> = new Map();
  //private static initialized = false;
  
  // Initialize skill database

    static async extractSkillsWithAI(text: string): Promise<{ 
        skills: string[]; 
        categories: Record<string, string[]>; 
        experienceSummary: string; // 👈 關鍵修正：加入這個屬性
    }> {
        console.log("🤖 NLPProcessor: Calling Gemini API for detailed skill extraction...");


        // 使用 callGeminiAnalysis 呼叫 AI
        //const analysisResult = await callGeminiAnalysis(text);
        const resumeSkills = await callGeminiAnalysis(
            text,                     // 傳入履歷文本作為 JD/Resume 的主要文本
            null,                     // 第二個參數 (Resume) 在單文本分析中可填 null
            'SKILL_EXTRACTION'  as AnalysisMode      // 模式：提取技能 (假設這是你原本的模式名)
        ) as AnalysisResult;

        // 將 AI 的結構化輸出轉換為 routes.ts 期望的格式
        const categories: Record<string, string[]> = {
            // 由於 routes.ts 中使用了 categories 變數，我們必須提供一個分類結構
            technical: resumeSkills.hardSkills || [],
            soft: resumeSkills.softSkills || [],
            // 如果 Gemini 返回更多分類 (如 'languages', 'tools' 等)，您也可以在這裡添加
        };
        // 3. 合併所有技能到一個陣列
        const allSkills = [
            ...categories.technical, // 直接使用 categories 中的陣列
            ...categories.soft,
        ];

        console.log("🔥 AI Raw Extracted Skills:", allSkills);
        // 4. 返回結果
        return {
            skills: allSkills,
            categories: categories,
            // 如果你需要返回 experienceSummary，則需要在這裡添加
            experienceSummary: resumeSkills.experienceSummary, 
        };

       //}; 

}


  /* static initialize() {
    if (this.initialized) return;
    
    // Build skill database
    Object.entries(this.skillsData).forEach(([category, skills]) => {
      skills.forEach(skill => {
        this.skillDatabase.set(skill.toLowerCase(), category);
      });
    });
    
    this.initialized = true;
  } */

  // Simple but effective keyword extraction
  static extractKeywords(
    text: string, 
    options: {
      maxKeywords?: number;
      minWordLength?: number;
    } = {}
  ): {
    keywords: string[];
    skillKeywords: Array<{keyword: string; category: string}>;
    phrases: string[];
  } {
    NLPProcessor.initialize(); // ⚡️ 核心修正：使用類別名稱來呼叫靜態初始化方法
    
    const { maxKeywords = 50, minWordLength = 3 } = options;
    
    // Clean and tokenize text
    const cleanText = text.toLowerCase()
      .replace(/[^\w\s]/g, ' ') 
      .replace(/\s+/g, ' ')
      .trim();
    
    // Extract words and phrases
    const words = cleanText.split(/\s+/);
    const wordFreq = new Map<string, number>();
    const phrases: string[] = [];
    
    // Count word frequencies
    words.forEach(word => {
      if (word.length >= minWordLength && !this.isStopWord(word) && !word.includes('.')) {
        wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
      }
    }); // <--- 這裡必須是 wordFreq 迴圈的結束

    // Extract 2-3 word phrases
    for (let i = 0; i < words.length - 1; i++) {
      const phrase2 = `${words[i]} ${words[i + 1]}`;
      if (phrase2.length > 6 && !this.hasStopWords(phrase2)) {
        phrases.push(phrase2);
      }
      
      if (i < words.length - 2) {
        const phrase3 = `${words[i]} ${words[i + 1]} ${words[i + 2]}`;
        if (phrase3.length > 10 && !this.hasStopWords(phrase3)) {
          phrases.push(phrase3);
        }
      }
    }
    
  //    // Sort keywords by frequency
  //    const keywords = Array.from(wordFreq.entries())
  //      .sort((a, b) => b[1] - a[1])
  //      .map(([word]) => word)
  //      //.slice(0, maxKeywords);
  //      // ⚡️ 修正 2：減少純單詞的數量，例如只取前 20 個
  //      .slice(0, 20); 


  //    // Add relevant phrases
  //    keywords.push(...phrases.slice(0, Math.floor(maxKeywords / 3)));
    
  //    // Identify skills
  //    const skillKeywords = this.identifySkills([...keywords, ...phrases]);
    
  //    return {
  //      keywords: keywords.slice(0, maxKeywords),
  //      skillKeywords,
  //      phrases: phrases.slice(0, 15)
  //    };
  //  }

// ------------------------------------------------------------------
    // ⚡️ 修正：優化後的關鍵字篩選和返回邏輯 (使用你提供的程式碼)
    // ------------------------------------------------------------------
    
    // Sort keywords by frequency (依然計算，但現在只作為候選)
    const wordKeywords = Array.from(wordFreq.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([word]) => word)
        .slice(0, 20); 

    // Combine candidate words and all extracted phrases
    // 使用 Set 進行去重
    let combinedKeywords = new Set([...wordKeywords, ...phrases]); 

    // 優先篩選出高品質的關鍵字
    const finalKeywords = Array.from(combinedKeywords).filter(k => {
        // 1. 優先保留包含空格的短語 (通常是複合技能)
        if (k.includes(' ')) return true;
        
        // 2. 保留長度超過 5 的單詞 (例如: "finance", "abap", "system")
        if (k.length >= 5) return true;
        
        // 3. 排除長度過短且不是公認縮寫的單詞 (例如: "you", "this", "our")
        return false;
    });

    // Identify skills (使用經過篩選的最終列表)
    const skillKeywords = this.identifySkills(finalKeywords); 
    // ⚡️ 修正：添加日誌輸出
    console.log("💼 JD Extracted Keywords:", finalKeywords.slice(0, 50)); 
    console.log("💼 JD Extracted Skill Keywords:", skillKeywords.slice(0, 10));
    // 返回時使用篩選過且去重後的列表
    return {
        keywords: finalKeywords.slice(0, maxKeywords), 
        skillKeywords,
        phrases: phrases.slice(0, Math.floor(maxKeywords / 3)) 
    };
}
    
  // Check if word is a stop word
  private static isStopWord(word: string): boolean {
    const stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
      'by', 'about', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
      'up', 'down', 'out', 'off', 'over', 'under', 'again', 'further', 'then', 'once',
      'here', 'there', 'when', 'where', 'why', 'how', 'all', 'any', 'both', 'each',
      'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
      'own', 'same', 'so', 'than', 'too', 'very', 'can', 'will', 'just', 'should',
      'now', 'year', 'years', 'experience', 'work', 'working', 'job', 'position', 'role',
        'client', 'seeking', 'consultant', 'delivery', 'solutions', 'environment', 
        'closely', 'effective', 'optimisation', 'opportunity', 'join', 'high', 
        'team', 'contribute', 'strategic', 'digital', 'transformation', 'key', 
        'responsibilities', 'deliver', 'end', 'including', 'participate', 'conduct', 
        'collaborate', 'gather', 'expertise', 'requirements', 'provide', 'functional', 
        'strong', 'ability', 'our', 'seeking', 'experienced', 'delivery', 'solutions', 
        'within', 'this', 'you', 'ensure', 'implementation', 'excellent', 'activities', 
        'translate', 'engagement', 'skills', 'processes', 'complex', 'upgrade',
        'end-to-end', 'endtoend', 'participate', 'deliver', 'modules', 'audit', 'laws', 
        'regulations', 'local', 'compliance', 'initiatives', 'contribute', 'join',
        'endtoend', 'end-to-end', 'report', 'reporting', 'process', 'support',
         'within', 'broader', 'part', 'as', 'key', 'end', 'including', 'participate', 
        'conduct', 'collaborate', 'gather', 'expertise', 'requirements', 'provide', 
        'functional', 'strong', 'ability', 'our', 'seeking', 'experienced', 
        'delivery', 'solutions', 'within', 'this', 'you', 'ensure', 'implementation', 
        'excellent', 'activities', 'translate', 'engagement', 'skills', 'processes', 
        'complex', 'upgrade', 'endtoend', 'end-to-end', 'report', 'reporting', 
        'process', 'support', 'team', 'consultant', 'role', 'client', 'project', 
        'projects', 'team', 'teams', 'job', 'seeking', 'experienced', 'consultant', 
        'delivery', 'solutions', 'environment'
    ]);
    return stopWords.has(word.toLowerCase());
  }

  // Check if phrase contains stop words
  private static hasStopWords(phrase: string): boolean {
    const words = phrase.split(' ');
    return words.some(word => this.isStopWord(word));
  }

  // Identify skills from text
  private static identifySkills(textItems: string[]): Array<{keyword: string; category: string}> {
    const skills: Array<{keyword: string; category: string}> = [];
    
    textItems.forEach(item => {
      const lowerItem = item.toLowerCase().trim();
      
      // Exact match
      if (this.skillDatabase.has(lowerItem)) {
        skills.push({
          keyword: item,
          category: this.skillDatabase.get(lowerItem)!
        });
        return;
      }
      
      // Check for partial matches
      for (const [skill, category] of this.skillDatabase) {
        if (lowerItem.includes(skill) && skill.length > 2) {
          skills.push({ keyword: item, category });
          break;
        }
      }
    });
    
    return skills;
  }

  // // Compare keywords between job and resume (no AI cost)
  // static compareKeywords(
  //   jobKeywords: string[], 
  //   resumeKeywords: string[]
  // ): {
  //   exactMatches: string[];
  //   partialMatches: Array<{keyword: string; similarity: number; matchedWith: string}>;
  //   missingKeywords: string[];
  //   matchScore: number;
  // } {
  //   const jobSet = new Set(jobKeywords.map(k => k.toLowerCase()));
  //   const resumeSet = new Set(resumeKeywords.map(k => k.toLowerCase()));
    
  //   // Find exact matches
  //   const exactMatches = jobKeywords.filter(jk => 
  //     resumeSet.has(jk.toLowerCase())
  //   );
    
  //   // Find missing keywords
  //   let missingKeywords = jobKeywords.filter(jk => 
  //     !resumeSet.has(jk.toLowerCase())
  //   );
    
  //   // Find partial matches using simple string similarity
  //   const partialMatches: Array<{keyword: string; similarity: number; matchedWith: string}> = [];
    
  //   missingKeywords = missingKeywords.filter(jobKeyword => {
  //     const jobLower = jobKeyword.toLowerCase();
      
  //     for (const resumeKeyword of resumeKeywords) {
  //       const resumeLower = resumeKeyword.toLowerCase();
  //       const similarity = this.calculateSimilarity(jobLower, resumeLower);
        
  //       if (similarity >= 0.7) {
  //         partialMatches.push({
  //           keyword: jobKeyword,
  //           similarity,
  //           matchedWith: resumeKeyword
  //         });
  //         return false; // Remove from missing
  //       }
  //     }
  //     return true; // Keep in missing
  //   });
    
  //   // Calculate match score
  //   const totalKeywords = jobKeywords.length;
  //   const matchScore = totalKeywords > 0 ? 
  //     ((exactMatches.length + (partialMatches.length * 0.7)) / totalKeywords) * 100 : 0;
    
  //   return {
  //     exactMatches,
  //     partialMatches,
  //     missingKeywords,
  //     matchScore: Math.round(matchScore)
  //   };
  // }

static compareKeywords(
    jobKeywords: string[], 
    resumeKeywords: string[]
): {
    exactMatches: string[];
    partialMatches: Array<{keyword: string; similarity: number; matchedWith: string}>;
    missingKeywords: string[];
    matchScore: number;
} {
    // ⚡️ 修正 1: 先將所有關鍵字正規化，以便進行準確比較
    const normalizedJobKeywords = jobKeywords.map(k => this.normalizeKeyword(k));
    const normalizedResumeKeywords = resumeKeywords.map(k => this.normalizeKeyword(k));

    // 使用正規化後的集合進行快速查找
    const normalizedResumeSet = new Set(normalizedResumeKeywords);
    
    // 1. 找到精確匹配 (基於正規化後的版本)
    const exactMatches: string[] = [];
    const keywordsUsedInMatching: Set<string> = new Set(); // 用於避免重複匹配

    jobKeywords.forEach((jobKeyword, index) => {
        const normalizedJobKeyword = normalizedJobKeywords[index];
        
        // 檢查正規化後是否精確匹配
        if (normalizedResumeSet.has(normalizedJobKeyword)) {
            exactMatches.push(jobKeyword);
            keywordsUsedInMatching.add(jobKeyword);
        }
    });

    // 2. 找到初步的缺失關鍵字
    let missingKeywords = jobKeywords.filter(jk => 
        !keywordsUsedInMatching.has(jk)
    );
    
    // 3. 處理部分匹配 (Partial/Fuzzy Match)
    const partialMatches: Array<{keyword: string; similarity: number; matchedWith: string}> = [];
    
    missingKeywords = missingKeywords.filter(jobKeyword => {
    // 必須先對 JD 關鍵字進行正規化，這樣比較才有意義
    const normalizedJobKeyword = this.normalizeKeyword(jobKeyword);
   // 🚨 修正：針對 Resume Keywords 集合進行迭代，因為它們已經被正規化
    for (let i = 0; i < normalizedResumeKeywords.length; i++) {
        const normalizedResumeKeyword = normalizedResumeKeywords[i];
        
        // 🚨 修正：計算相似度時，使用正規化後的關鍵字
        const similarity = this.calculateSimilarity(normalizedJobKeyword, normalizedResumeKeyword);
        
        // ... (保持 if (similarity >= 0.55) 的邏輯)
        if (similarity >= 0.55) {
            partialMatches.push({
                // 🚀 核心修正：確保所有三個屬性都已提供
                keyword: jobKeyword,          // 來自 JD 的原始關鍵詞
                similarity: similarity,       // 計算出來的相似度分數
                matchedWith: resumeKeywords[i] // 來自履歷的原始關鍵詞
            });
            return false; // 從 missingKeywords 中移除
        }
    }
    return true;
    });
    
    // 4. 計算匹配分數
    const totalKeywords = jobKeywords.length;
    // 將 Partial Match 的權重設為 0.7，Exact Match 權重為 1.0
    const matchScore = totalKeywords > 0 ? 
      ((exactMatches.length + (partialMatches.length * 0.7)) / totalKeywords) * 100 : 0;
    
    return {
        exactMatches,
        partialMatches,
        missingKeywords,
        matchScore: Math.round(matchScore)
    };
}

  // ⚡️ 新增：通用的正規化函數
  private static normalizeKeyword(keyword: string): string {
    // 1. 聲明並進行基本清洗
    let normalized = keyword
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ') 
        .replace(/\s+/g, ' ')
        .trim();

    // 2. 進行 SAP 縮寫的替換 (這不是 return 語句)
    normalized = normalized
        .replace('s 4 hana', 's4hana')
        .replace('s 4hana', 's4hana')
        .replace('s/4 hana', 's4hana')
        .replace('s/4hana', 's4hana')
        .replace('fi co', 'fico')
        .replace('g l', 'gl')
        .replace('a p', 'ap')
        .replace('a r', 'ar');
    
    // 3. 在函式結尾處，進行唯一的一次返回
    return normalized; 
    
    // 🚨 確保這裡之後沒有任何程式碼
}

  // Simple string similarity calculation
  private static calculateSimilarity(str1: string, str2: string): number {
    // if (str1 === str2) return 1.0;
    
    // const longer = str1.length > str2.length ? str1 : str2;
    // const shorter = str1.length > str2.length ? str2 : str1;
    
    // if (longer.length === 0) return 1.0;
    
    // // Simple character-based similarity
    // let matches = 0;
    // for (let i = 0; i < shorter.length; i++) {
    //   if (longer.includes(shorter[i])) {
    //     matches++;
    //   }
    // }
    
    // return matches / longer.length;
    
    
    // ⚡️ 修正：使用 Jaccard 相似度計算
    // 1. 正規化並分詞
    const norm1 = this.normalizeKeyword(str1);
    const norm2 = this.normalizeKeyword(str2);

    if (norm1 === norm2) return 1.0;
    if (norm1.length === 0 || norm2.length === 0) return 0.0;

    // 將字串分割成單詞集合 (Set of Tokens)
    const set1 = new Set(norm1.split(' ').filter(t => t.length > 2));
    const set2 = new Set(norm2.split(' ').filter(t => t.length > 2));

    // 2. 計算交集 (Intersection)
    const intersection = new Set([...set1].filter(x => set2.has(x)));
    
    // 3. 計算聯集 (Union)
    const unionSize = set1.size + set2.size - intersection.size;

    if (unionSize === 0) return 0.0;

    // Jaccard 係數 = |交集| / |聯集|
    return intersection.size / unionSize;
  }

  // Categorize job requirements
  static categorizeJobRequirements(text: string): {
    required: string[];
    preferred: string[];
    certifications: string[];
    experience: Array<{skill: string; years?: number}>;
  } {
    const lines = text.split('\n').filter(line => line.trim());
    const required: string[] = [];
    const preferred: string[] = [];
    const certifications: string[] = [];
    const experience: Array<{skill: string; years?: number}> = [];
    
    const requiredKeywords = ['required', 'must have', 'essential', 'mandatory'];
    const preferredKeywords = ['preferred', 'nice to have', 'plus', 'bonus'];
    
    lines.forEach(line => {
      const lowerLine = line.toLowerCase();
      
      // Check for certifications
      if (lowerLine.includes('certified') || lowerLine.includes('certification')) {
        certifications.push(line.trim());
        return;
      }
      
      // Check for experience
      const expMatch = lowerLine.match(/(\d+)[\+\s]*year[s]?\s+.*?(experience|exp)/);
      if (expMatch) {
        experience.push({
          skill: line.trim(),
          years: parseInt(expMatch[1])
        });
        return;
      }
      
      // Categorize requirements
      const isRequired = requiredKeywords.some(kw => lowerLine.includes(kw));
      const isPreferred = preferredKeywords.some(kw => lowerLine.includes(kw));
      
      if (isRequired) {
        required.push(line.trim());
      } else if (isPreferred) {
        preferred.push(line.trim());
      }
    });
    
    return {
      required: required.slice(0, 20),
      preferred: preferred.slice(0, 15),
      certifications: certifications.slice(0, 10),
      experience: experience.slice(0, 10)
    };
  }

  // Generate content hash for caching
  static generateContentHash(content: string): string {
    return crypto.createHash('sha256')
      .update(content.trim().toLowerCase())
      .digest('hex');
  }

  // Extract job metadata
  static extractJobMetadata(text: string): {
    jobTitle?: string;
    company?: string;
    location?: string;
    salary?: string;
  } {
    const lines = text.split('\n').slice(0, 10);
    
    // Try to find job title (usually in first few lines)
    let jobTitle: string | undefined;
    for (const line of lines) {
      if (line.match(/(engineer|developer|manager|analyst|specialist|director|lead)/i)) {
        jobTitle = line.trim();
        break;
      }
    }
    
    // Find salary
    const salaryMatch = text.match(/\$[\d,]+(?:\s*-\s*\$[\d,]+)?/);
    
    // Find location (common patterns)
    const locationMatch = text.match(/(remote|new york|san francisco|california|london|toronto)/i);
    
    return {
      jobTitle,
      salary: salaryMatch ? salaryMatch[0] : undefined,
      location: locationMatch ? locationMatch[0] : undefined
    };
  }
}