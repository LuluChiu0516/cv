import { 
  type User, type InsertUser,
  type ResumeFile, type InsertResumeFile,
  type SkillProfile, type InsertSkillProfile,
  type EmbeddingStore, type InsertEmbeddingStore,
  type JobAnalysis, type InsertJobAnalysis,
  type KeywordCache, type InsertKeywordCache,
  type ResumeLibraryItem
} from "@shared/schema";
import { randomUUID } from "crypto";


// 🚀 關鍵修正 1：將 Map 宣告為檔案作用域變數 (Global within this file)
//    這樣 Storage 類別的任何實例，都可以訪問到相同的 Map。
const userFiles = new Map<string, User>();
const resumeFiles = new Map<string, ResumeFile>(); // <-- 我們關注的 Map
const skillProfiles = new Map<string, SkillProfile>();
const embeddings = new Map<string, EmbeddingStore>();
const jobAnalyses = new Map<string, JobAnalysis>();
const keywordCache = new Map<string, KeywordCache>();

// Enhanced storage interface supporting vector database operations
export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Resume library management
  createResumeFile(resumeFile: InsertResumeFile): Promise<ResumeFile>;
  getResumeFile(id: string): Promise<ResumeFile | undefined>;
  getUserResumeFiles(userId: string): Promise<ResumeLibraryItem[]>;
  findResumeByContentHash(userId: string, contentHash: string): Promise<ResumeFile | undefined>;
  updateResumeFileProcessing(id: string, updates: Partial<Pick<ResumeFile, 'extractedSkills' | 'compressedProfile' | 'embedding' | 'processedAt'>>): Promise<void>;
  reactivateResumeFile(id: string): Promise<void>;
  deactivateResumeFile(id: string): Promise<void>;
  
  // Skill profiles
  createSkillProfile(skillProfile: InsertSkillProfile): Promise<SkillProfile>;
  getSkillProfilesByResumeId(resumeFileId: string): Promise<SkillProfile[]>;
  
  // Vector embeddings
  storeEmbedding(embedding: InsertEmbeddingStore): Promise<EmbeddingStore>;
  findSimilarContent(embedding: number[], contentType: string, limit?: number): Promise<Array<EmbeddingStore & {similarity: number}>>;
  
  // Job analysis
  createJobAnalysis(analysis: InsertJobAnalysis): Promise<JobAnalysis>;
  getJobAnalysis(id: string): Promise<JobAnalysis | undefined>;
  getUserJobAnalyses(userId: string, limit?: number): Promise<JobAnalysis[]>;
  
  // Keyword caching
  getCachedKeywords(contentHash: string): Promise<KeywordCache | undefined>;
  setCachedKeywords(cache: InsertKeywordCache): Promise<KeywordCache>;
}

//  export class MemStorage implements IStorage {
//    private users: Map<string, User>;
//    private resumeFiles: Map<string, ResumeFile>;
//    private skillProfiles: Map<string, SkillProfile>;
//    private embeddings: Map<string, EmbeddingStore>;
//    private jobAnalyses: Map<string, JobAnalysis>;
//    private keywordCache: Map<string, KeywordCache>;


//    constructor() {
//      this.users = new Map();
//      this.resumeFiles = new Map();
//      this.skillProfiles = new Map();
//      this.embeddings = new Map();
//      this.jobAnalyses = new Map();
//      this.keywordCache = new Map();
//    }
 export class MemStorage implements IStorage {
     // 🚀 關鍵修正 1：將屬性設為 static，並在宣告時直接初始化。
     // 這樣 Map 屬於類別本身，而非個別實例。
     private instanceId: string;
     private static users: Map<string, User> = new Map();
     private static resumeFiles: Map<string, ResumeFile> = new Map();
     private static skillProfiles: Map<string, SkillProfile> = new Map();
     private static embeddings: Map<string, EmbeddingStore> = new Map();
     private static jobAnalyses: Map<string, JobAnalysis> = new Map();
     private static keywordCache: Map<string, KeywordCache> = new Map();

     // 2. 清除 constructor (建構函式)
     constructor() {
        this.instanceId = Math.random().toString(36).substring(2, 9);
        console.log(`[Storage Debug] MemStorage instance created: ID ${this.instanceId}`);
        // 刪除或清空 constructor 內的所有初始化程式碼
     }
     // ... 其他方法 (如 getResumeFile, createResumeFile) 



  // User management methods
  async getUser(id: string): Promise<User | undefined> {
    return MemStorage.users.get(id);
  }

  // async getUserByUsername(username: string): Promise<User | undefined> {
  //   return Array.from(MemStorage.users.values()).find(
  //     (user) => MemStorage.username === username,
  //   );
  // }
  async getUserByUsername(username: string): Promise<User | undefined> {
      // 修正點：使用迴圈中的 user 物件，並存取其 username 屬性
      return Array.from(MemStorage.users.values()).find(
          (user) => user.username === username, 
      );
  }


  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    MemStorage.users.set(id, user);
    return user;
  }

  // Resume library methods
  async createResumeFile(insertResumeFile: InsertResumeFile): Promise<ResumeFile> {
    // 這裡不使用 randomUUID()，直接使用 contentHash 作為主 ID
    const id = insertResumeFile.contentHash; 
    //const id = randomUUID();

    const newResumeFile: ResumeFile = {
      //id: insertResumeFile.contentHash, 
      id: id, 
      userId: insertResumeFile.userId || null,
      filename: insertResumeFile.filename,
      content: insertResumeFile.content,
      contentHash: insertResumeFile.contentHash,
      fileType: insertResumeFile.fileType,
      //extractedSkills: insertResumeFile.extractedSkills || null,
      extractedSkills: (insertResumeFile as any).extractedSkills || null, // ⚠️ Use 'as any' for now
      compressedProfile: insertResumeFile.compressedProfile || null,
      embedding: (insertResumeFile as any).embedding || null, // ⚠️ Use 'as any' for now
      //embedding: insertResumeFile.embedding || null,
      isActive: true,
      uploadedAt: new Date(),
      //updatedAt: new Date(),
      processedAt: null,
    };
    //this.resumeFiles.set(id, resumeFile);
    MemStorage.resumeFiles.set(newResumeFile.id, newResumeFile); 
    // ⚠️ 為了偵錯，確認回傳的 ID 是 Content Hash 格式
    console.log(`[Storage Debug] Saved file with ID: ${id}`);
    return newResumeFile;
  }

  async getResumeFile(id: string): Promise<ResumeFile | undefined> {
    //return this.resumeFiles.get(id);
     // 💡 確保這裡直接使用 ID 查找
    const file = MemStorage.resumeFiles.get(id); 
    
    // 🚨 臨時偵錯 Log，請在 storage.ts 內加入！
    console.log(`[Storage Debug] Attempting to retrieve ID: ${id}`);
    console.log(`[Storage Debug] Retrieval result: ${file ? 'FOUND' : 'NOT FOUND'}`);
    
    return file;
  
  }

  async getUserResumeFiles(userId: string): Promise<ResumeLibraryItem[]> {
    return Array.from(MemStorage.resumeFiles.values())
      .filter(file => file.userId === userId && file.isActive === true)
      .map(file => ({
        id: file.id,
        filename: file.filename,
        fileType: file.fileType,
        extractedSkills: file.extractedSkills || [],
        compressedProfile: file.compressedProfile || '',
        isActive: file.isActive === true,
        uploadedAt: file.uploadedAt?.toISOString() || new Date().toISOString(),
        processedAt: file.processedAt?.toISOString(),
      }));
  }

  async updateResumeFileProcessing(
    id: string, 
    updates: Partial<Pick<ResumeFile, 'extractedSkills' | 'compressedProfile' | 'embedding' | 'processedAt'>>
  ): Promise<void> {
    const resumeFile = MemStorage.resumeFiles.get(id);
    if (resumeFile) {
      Object.assign(resumeFile, updates, { processedAt: new Date() });
      MemStorage.resumeFiles.set(id, resumeFile);
    }
  }

  async findResumeByContentHash(userId: string, contentHash: string): Promise<ResumeFile | undefined> {
    return Array.from(MemStorage.resumeFiles.values())
      .find(file => file.userId === userId && file.contentHash === contentHash);
  }

  async reactivateResumeFile(id: string): Promise<void> {
    const resumeFile = MemStorage.resumeFiles.get(id);
    if (resumeFile) {
      resumeFile.isActive = true;
      resumeFile.processedAt = new Date();
      MemStorage.resumeFiles.set(id, resumeFile);
    }
  }

  async deactivateResumeFile(id: string): Promise<void> {
    const resumeFile = MemStorage.resumeFiles.get(id);
    if (resumeFile) {
      resumeFile.isActive = false;
      MemStorage.resumeFiles.set(id, resumeFile);
    }
  }

  // Skill profile methods
  async createSkillProfile(insertSkillProfile: InsertSkillProfile): Promise<SkillProfile> {
    const id = randomUUID();
    const skillProfile: SkillProfile = {
      id,
      resumeFileId: insertSkillProfile.resumeFileId || null,
      skillCategory: insertSkillProfile.skillCategory,
      skillName: insertSkillProfile.skillName,
      proficiencyLevel: insertSkillProfile.proficiencyLevel || null,
      yearsExperience: insertSkillProfile.yearsExperience || null,
      contextDescription: insertSkillProfile.contextDescription || null,
      createdAt: new Date(),
    };
    MemStorage.skillProfiles.set(id, skillProfile);
    return skillProfile;
  }

  async getSkillProfilesByResumeId(resumeFileId: string): Promise<SkillProfile[]> {
    return Array.from(MemStorage.skillProfiles.values())
      .filter(profile => profile.resumeFileId === resumeFileId);
  }

  // Vector embedding methods
  async storeEmbedding(insertEmbedding: InsertEmbeddingStore): Promise<EmbeddingStore> {
    const id = randomUUID();
    const embedding: EmbeddingStore = {
      id,
      contentType: insertEmbedding.contentType,
      contentId: insertEmbedding.contentId,
      textContent: insertEmbedding.textContent,
      embedding: insertEmbedding.embedding,
      metadata: insertEmbedding.metadata || null,
      createdAt: new Date(),
    };
    MemStorage.embeddings.set(id, embedding);
    return embedding;
  }

  async findSimilarContent(
    queryEmbedding: number[], 
    contentType: string, 
    limit = 10
  ): Promise<Array<EmbeddingStore & {similarity: number}>> {
    const results = Array.from(MemStorage.embeddings.values())
      .filter(item => item.contentType === contentType)
      .map(item => ({
        ...item,
        similarity: this.cosineSimilarity(queryEmbedding, item.embedding || [])
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
    
    return results;
  }

  // Job analysis methods
  async createJobAnalysis(insertAnalysis: InsertJobAnalysis): Promise<JobAnalysis> {
    const id = randomUUID();
    const analysis: JobAnalysis = {
      id,
      userId: insertAnalysis.userId || null,
      jobTitle: insertAnalysis.jobTitle || null,
      jobDescription: insertAnalysis.jobDescription,
      resumeFileIds: insertAnalysis.resumeFileIds || null,
      extractedKeywords: insertAnalysis.extractedKeywords || null,
      requiredSkills: insertAnalysis.requiredSkills || null,
      preferredSkills: insertAnalysis.preferredSkills || null,
      certifications: insertAnalysis.certifications || null,
      matchingKeywords: insertAnalysis.matchingKeywords || null,
      missingKeywords: insertAnalysis.missingKeywords || null,
      partialMatches: insertAnalysis.partialMatches || null,
      overallMatchScore: insertAnalysis.overallMatchScore || null,
      skillMatchScore: insertAnalysis.skillMatchScore || null,
      experienceMatchScore: insertAnalysis.experienceMatchScore || null,
      suggestions: insertAnalysis.suggestions || null,
      suggestedBulletPoints: insertAnalysis.suggestedBulletPoints || null,
      aiProcessingCost: insertAnalysis.aiProcessingCost || null,
      createdAt: new Date(),
      processedAt: null,
    };
    MemStorage.jobAnalyses.set(id, analysis);
    return analysis;
  }

  async getJobAnalysis(id: string): Promise<JobAnalysis | undefined> {
    return MemStorage.jobAnalyses.get(id);
  }

  async getUserJobAnalyses(userId: string, limit = 20): Promise<JobAnalysis[]> {
    return Array.from(MemStorage.jobAnalyses.values())
      .filter(analysis => analysis.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, limit);
  }

  // Keyword caching methods
  async getCachedKeywords(contentHash: string): Promise<KeywordCache | undefined> {
    return MemStorage.keywordCache.get(contentHash);
  }

  async setCachedKeywords(insertCache: InsertKeywordCache): Promise<KeywordCache> {
    const id = randomUUID();
    const cache: KeywordCache = {
      id,
      contentHash: insertCache.contentHash,
      extractedKeywords: insertCache.extractedKeywords || null,
      skillCategories: insertCache.skillCategories || null,
      processingMethod: insertCache.processingMethod,
      createdAt: new Date(),
    };
    MemStorage.keywordCache.set(insertCache.contentHash, cache);
    return cache;
  }

  // Utility method for cosine similarity calculation
  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) return 0;
    
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}

export const storage = new MemStorage();