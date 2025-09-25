import * as crypto from 'crypto';

// Simplified local NLP processing utilities to minimize AI API usage
export class NLPProcessor {
  private static skillDatabase: Map<string, string> = new Map();
  private static initialized = false;
  
  // Comprehensive skill database
  private static skillsData = {
    programming: [
      'javascript', 'typescript', 'python', 'java', 'c#', 'c++', 'php', 'ruby', 
      'go', 'rust', 'swift', 'kotlin', 'scala', 'clojure', 'r', 'matlab', 'perl'
    ],
    web: [
      'html', 'css', 'react', 'angular', 'vue', 'svelte', 'next.js', 'nuxt.js',
      'node.js', 'express', 'koa', 'fastapi', 'django', 'flask', 'spring boot',
      'asp.net', 'laravel', 'symfony', 'rails'
    ],
    database: [
      'mysql', 'postgresql', 'mongodb', 'redis', 'sqlite', 'oracle', 'sql server',
      'dynamodb', 'elasticsearch', 'cassandra', 'neo4j', 'firebase', 'supabase'
    ],
    cloud: [
      'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'gitlab ci',
      'github actions', 'terraform', 'ansible', 'vagrant', 'nginx', 'apache'
    ],
    datascience: [
      'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'scikit-learn',
      'pandas', 'numpy', 'jupyter', 'tableau', 'power bi', 'spark', 'hadoop'
    ],
    mobile: [
      'ios', 'android', 'react native', 'flutter', 'xamarin', 'ionic',
      'swift', 'objective-c', 'kotlin', 'java android'
    ],
    business: [
      'project management', 'agile', 'scrum', 'kanban', 'leadership', 'communication',
      'teamwork', 'problem solving', 'analytical thinking', 'strategic planning'
    ],
    tools: [
      'git', 'svn', 'jira', 'confluence', 'slack', 'teams', 'figma', 'sketch',
      'photoshop', 'illustrator', 'excel', 'powerpoint', 'salesforce', 'sap'
    ]
  };

  // Initialize skill database
  static initialize() {
    if (this.initialized) return;
    
    // Build skill database
    Object.entries(this.skillsData).forEach(([category, skills]) => {
      skills.forEach(skill => {
        this.skillDatabase.set(skill.toLowerCase(), category);
      });
    });
    
    this.initialized = true;
  }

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
    this.initialize();
    
    const { maxKeywords = 50, minWordLength = 3 } = options;
    
    // Clean and tokenize text
    const cleanText = text.toLowerCase()
      .replace(/[^\w\s\.\-\+#]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    // Extract words and phrases
    const words = cleanText.split(/\s+/);
    const wordFreq = new Map<string, number>();
    const phrases: string[] = [];
    
    // Count word frequencies
    words.forEach(word => {
      if (word.length >= minWordLength && !this.isStopWord(word)) {
        wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
      }
    });
    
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
    
    // Sort keywords by frequency
    const keywords = Array.from(wordFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([word]) => word)
      .slice(0, maxKeywords);
    
    // Add relevant phrases
    keywords.push(...phrases.slice(0, Math.floor(maxKeywords / 3)));
    
    // Identify skills
    const skillKeywords = this.identifySkills([...keywords, ...phrases]);
    
    return {
      keywords: keywords.slice(0, maxKeywords),
      skillKeywords,
      phrases: phrases.slice(0, 15)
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
      'now', 'year', 'years', 'experience', 'work', 'working', 'job', 'position', 'role'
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

  // Compare keywords between job and resume (no AI cost)
  static compareKeywords(
    jobKeywords: string[], 
    resumeKeywords: string[]
  ): {
    exactMatches: string[];
    partialMatches: Array<{keyword: string; similarity: number; matchedWith: string}>;
    missingKeywords: string[];
    matchScore: number;
  } {
    const jobSet = new Set(jobKeywords.map(k => k.toLowerCase()));
    const resumeSet = new Set(resumeKeywords.map(k => k.toLowerCase()));
    
    // Find exact matches
    const exactMatches = jobKeywords.filter(jk => 
      resumeSet.has(jk.toLowerCase())
    );
    
    // Find missing keywords
    let missingKeywords = jobKeywords.filter(jk => 
      !resumeSet.has(jk.toLowerCase())
    );
    
    // Find partial matches using simple string similarity
    const partialMatches: Array<{keyword: string; similarity: number; matchedWith: string}> = [];
    
    missingKeywords = missingKeywords.filter(jobKeyword => {
      const jobLower = jobKeyword.toLowerCase();
      
      for (const resumeKeyword of resumeKeywords) {
        const resumeLower = resumeKeyword.toLowerCase();
        const similarity = this.calculateSimilarity(jobLower, resumeLower);
        
        if (similarity >= 0.7) {
          partialMatches.push({
            keyword: jobKeyword,
            similarity,
            matchedWith: resumeKeyword
          });
          return false; // Remove from missing
        }
      }
      return true; // Keep in missing
    });
    
    // Calculate match score
    const totalKeywords = jobKeywords.length;
    const matchScore = totalKeywords > 0 ? 
      ((exactMatches.length + (partialMatches.length * 0.7)) / totalKeywords) * 100 : 0;
    
    return {
      exactMatches,
      partialMatches,
      missingKeywords,
      matchScore: Math.round(matchScore)
    };
  }

  // Simple string similarity calculation
  private static calculateSimilarity(str1: string, str2: string): number {
    if (str1 === str2) return 1.0;
    
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    // Simple character-based similarity
    let matches = 0;
    for (let i = 0; i < shorter.length; i++) {
      if (longer.includes(shorter[i])) {
        matches++;
      }
    }
    
    return matches / longer.length;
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