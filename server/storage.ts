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

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private resumeFiles: Map<string, ResumeFile>;
  private skillProfiles: Map<string, SkillProfile>;
  private embeddings: Map<string, EmbeddingStore>;
  private jobAnalyses: Map<string, JobAnalysis>;
  private keywordCache: Map<string, KeywordCache>;

  constructor() {
    this.users = new Map();
    this.resumeFiles = new Map();
    this.skillProfiles = new Map();
    this.embeddings = new Map();
    this.jobAnalyses = new Map();
    this.keywordCache = new Map();
  }

  // User management methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Resume library methods
  async createResumeFile(insertResumeFile: InsertResumeFile): Promise<ResumeFile> {
    const id = randomUUID();
    const resumeFile: ResumeFile = {
      id,
      userId: insertResumeFile.userId || null,
      filename: insertResumeFile.filename,
      content: insertResumeFile.content,
      contentHash: insertResumeFile.contentHash,
      fileType: insertResumeFile.fileType,
      extractedSkills: insertResumeFile.extractedSkills || null,
      compressedProfile: insertResumeFile.compressedProfile || null,
      embedding: insertResumeFile.embedding || null,
      isActive: true,
      uploadedAt: new Date(),
      processedAt: null,
    };
    this.resumeFiles.set(id, resumeFile);
    return resumeFile;
  }

  async getResumeFile(id: string): Promise<ResumeFile | undefined> {
    return this.resumeFiles.get(id);
  }

  async getUserResumeFiles(userId: string): Promise<ResumeLibraryItem[]> {
    return Array.from(this.resumeFiles.values())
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
    const resumeFile = this.resumeFiles.get(id);
    if (resumeFile) {
      Object.assign(resumeFile, updates, { processedAt: new Date() });
      this.resumeFiles.set(id, resumeFile);
    }
  }

  async findResumeByContentHash(userId: string, contentHash: string): Promise<ResumeFile | undefined> {
    return Array.from(this.resumeFiles.values())
      .find(file => file.userId === userId && file.contentHash === contentHash);
  }

  async reactivateResumeFile(id: string): Promise<void> {
    const resumeFile = this.resumeFiles.get(id);
    if (resumeFile) {
      resumeFile.isActive = true;
      resumeFile.processedAt = new Date();
      this.resumeFiles.set(id, resumeFile);
    }
  }

  async deactivateResumeFile(id: string): Promise<void> {
    const resumeFile = this.resumeFiles.get(id);
    if (resumeFile) {
      resumeFile.isActive = false;
      this.resumeFiles.set(id, resumeFile);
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
    this.skillProfiles.set(id, skillProfile);
    return skillProfile;
  }

  async getSkillProfilesByResumeId(resumeFileId: string): Promise<SkillProfile[]> {
    return Array.from(this.skillProfiles.values())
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
    this.embeddings.set(id, embedding);
    return embedding;
  }

  async findSimilarContent(
    queryEmbedding: number[], 
    contentType: string, 
    limit = 10
  ): Promise<Array<EmbeddingStore & {similarity: number}>> {
    const results = Array.from(this.embeddings.values())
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
    this.jobAnalyses.set(id, analysis);
    return analysis;
  }

  async getJobAnalysis(id: string): Promise<JobAnalysis | undefined> {
    return this.jobAnalyses.get(id);
  }

  async getUserJobAnalyses(userId: string, limit = 20): Promise<JobAnalysis[]> {
    return Array.from(this.jobAnalyses.values())
      .filter(analysis => analysis.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, limit);
  }

  // Keyword caching methods
  async getCachedKeywords(contentHash: string): Promise<KeywordCache | undefined> {
    return this.keywordCache.get(contentHash);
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
    this.keywordCache.set(insertCache.contentHash, cache);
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