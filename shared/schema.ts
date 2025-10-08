import { sql } from "drizzle-orm";
import { pgTable, text, varchar, json, timestamp, boolean, real, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

// Enhanced resume files with vector embeddings and skill extraction
export const resumeFiles = pgTable("resume_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  filename: text("filename").notNull(),
  content: text("content").notNull(),
  contentHash: text("content_hash").notNull(), // Hash for detecting duplicate content
  fileType: text("file_type").notNull(),
  extractedSkills: json("extracted_skills").$type<string[]>(),
  compressedProfile: text("compressed_profile"), // Condensed work experience summary
  embedding: json("embedding").$type<number[]>(), // Vector embedding for similarity search
  isActive: boolean("is_active").default(true),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
  processedAt: timestamp("processed_at"),
});

// Skill profiles for efficient matching
export const skillProfiles = pgTable("skill_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  resumeFileId: varchar("resume_file_id").references(() => resumeFiles.id),
  skillCategory: text("skill_category").notNull(), // e.g., "technical", "soft", "certification"
  skillName: text("skill_name").notNull(),
  proficiencyLevel: text("proficiency_level"), // e.g., "beginner", "intermediate", "expert"
  yearsExperience: integer("years_experience"),
  contextDescription: text("context_description"), // Where/how this skill was used
  createdAt: timestamp("created_at").defaultNow(),
});

// Vector storage for efficient similarity matching
export const embeddingStore = pgTable("embedding_store", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contentType: text("content_type").notNull(), // "resume", "job_description", "skill"
  contentId: varchar("content_id").notNull(), // Reference to source content
  textContent: text("text_content").notNull(),
  embedding: json("embedding").$type<number[]>().notNull(),
  metadata: json("metadata").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").defaultNow(),
});



// Enhanced job analysis with local NLP processing results
export const jobAnalyses = pgTable("job_analyses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  jobTitle: text("job_title"),
  jobDescription: text("job_description").notNull(),
  resumeFileIds: json("resume_file_ids").$type<string[]>(), // Multiple resumes can be compared
  
  // Local NLP extraction results (no AI cost)
  extractedKeywords: json("extracted_keywords").$type<string[]>(),
  requiredSkills: json("required_skills").$type<string[]>(),
  preferredSkills: json("preferred_skills").$type<string[]>(),
  certifications: json("certifications").$type<string[]>(),
  
  // Comparison results (set operations, no AI cost)
  matchingKeywords: json("matching_keywords").$type<string[]>(),
  missingKeywords: json("missing_keywords").$type<string[]>(),
  partialMatches: json("partial_matches").$type<Array<{keyword: string; similarity: number}>>(),
  
  // Similarity scores
  overallMatchScore: real("overall_match_score"),
  skillMatchScore: real("skill_match_score"),
  experienceMatchScore: real("experience_match_score"),
  
  // AI-generated content (only this uses API)
  suggestions: json("suggestions").$type<string[]>(),
  suggestedBulletPoints: json("suggested_bullet_points").$type<string[]>(),
  aiProcessingCost: real("ai_processing_cost"), // Track API usage
  
  createdAt: timestamp("created_at").defaultNow(),
  processedAt: timestamp("processed_at"),
});

// Keyword extraction cache (avoid re-processing)
export const keywordCache = pgTable("keyword_cache", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contentHash: text("content_hash").unique().notNull(), // Hash of input text
  extractedKeywords: json("extracted_keywords").$type<string[]>(),
  skillCategories: json("skill_categories").$type<Record<string, string[]>>(),
  processingMethod: text("processing_method").notNull(), // "spacy", "nltk", "keybert"
  createdAt: timestamp("created_at").defaultNow(),
});

// Schema definitions for all tables
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

// export const insertResumeFileSchema = createInsertSchema(resumeFiles).omit({
//   id: true,
//   uploadedAt: true,
//   processedAt: true,
// });

export const insertResumeFileSchema = createInsertSchema(resumeFiles)
  .omit({
    id: true,
    uploadedAt: true,
    processedAt: true,
  })
  // 🚀 關鍵修正：使用 .extend 覆蓋 extractedSkills 和 embedding 的 Zod 類型
  .extend({
    // 確保它們是陣列，且可以為 null 或 undefined (可選)
    extractedSkills: z.array(z.string()).nullable().optional(), 
    embedding: z.array(z.number()).nullable().optional(),
    
    // 也要修正 compressedProfile，以防它也有問題
    compressedProfile: z.string().nullable().optional(), 
  });

export const insertSkillProfileSchema = createInsertSchema(skillProfiles).omit({
  id: true,
  createdAt: true,
});

// export const insertEmbeddingStoreSchema = createInsertSchema(embeddingStore).omit({
//   id: true,
//   createdAt: true,
// });

// 🚀 關鍵修正：修改為以下內容
export const insertEmbeddingStoreSchema = createInsertSchema(embeddingStore).omit({
  id: true,
  createdAt: true,
})
.extend({
  // 1. 修正 embedding 的 Zod 類型為標準的 number[]
  // 這裡設為必填，因為在 Drizzle Table 中它是 notNull()
  embedding: z.array(z.number()), 
  
  // 2. 修正 metadata 的 Zod 類型，使其接受 null
  metadata: z.record(z.string(), z.any()).nullable().optional(),
});


// export const insertJobAnalysisSchema = createInsertSchema(jobAnalyses).omit({
//   id: true,
//   createdAt: true,
//   processedAt: true,
// });
export const insertJobAnalysisSchema = createInsertSchema(jobAnalyses).omit({
  id: true,
  createdAt: true,
  processedAt: true,
})
.extend({
  // 🚀 關鍵修正：將所有 JSON Array 欄位設定為 nullable().optional()
  
  // 1. 修正 resumeFileIds
  resumeFileIds: z.array(z.string()).nullable().optional(), 
  
  // 2. 修正所有 NLP 提取結果
  extractedKeywords: z.array(z.string()).nullable().optional(),
  requiredSkills: z.array(z.string()).nullable().optional(),
  preferredSkills: z.array(z.string()).nullable().optional(),
  certifications: z.array(z.string()).nullable().optional(),
  
  // 3. 修正所有比對結果
  matchingKeywords: z.array(z.string()).nullable().optional(),
  missingKeywords: z.array(z.string()).nullable().optional(),
  // ⚠️ partialMatches 是更複雜的陣列類型，請確保它匹配：
  partialMatches: z.array(z.object({
    keyword: z.string(), 
    similarity: z.number() 
  })).nullable().optional(),
  
  // 4. 修正 AI 輸出結果
  suggestions: z.array(z.string()).nullable().optional(),
  suggestedBulletPoints: z.array(z.string()).nullable().optional(),
});


export const insertKeywordCacheSchema = createInsertSchema(keywordCache).omit({
  id: true,
  createdAt: true,
})
.extend({
  // 1. 修正 extractedKeywords (string 陣列)
  extractedKeywords: z.array(z.string()).nullable().optional(),
  // 2. 修正 skillCategories (Record<string, string[]> 物件)
  // 這是較複雜的 JSON 類型，需要明確定義 Zod 類型
  skillCategories: z.record(z.string(), z.array(z.string())).nullable().optional(), 
});

// Type definitions
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type ResumeFile = typeof resumeFiles.$inferSelect;
export type InsertResumeFile = z.infer<typeof insertResumeFileSchema>;
export type SkillProfile = typeof skillProfiles.$inferSelect;
export type InsertSkillProfile = z.infer<typeof insertSkillProfileSchema>;
export type EmbeddingStore = typeof embeddingStore.$inferSelect;
export type InsertEmbeddingStore = z.infer<typeof insertEmbeddingStoreSchema>;
export type JobAnalysis = typeof jobAnalyses.$inferSelect;
export type InsertJobAnalysis = z.infer<typeof insertJobAnalysisSchema>;
export type KeywordCache = typeof keywordCache.$inferSelect;
export type InsertKeywordCache = z.infer<typeof insertKeywordCacheSchema>;

// Enhanced frontend types for advanced features
export interface KeywordAnalysis {
  keyword: string;
  found: boolean;
  frequency?: number;
  similarity?: number; // For partial matches
  category?: string; // "technical", "soft", "certification"
  importance?: number; // Calculated importance score
}

export interface EnhancedResumeAnalysisResult {
  analysisId: string;
  jobTitle?: string;
  
  // Keywords and skills
  jobKeywords: string[];
  resumeKeywords: string[];
  missingKeywords: string[];
  matchingKeywords: string[];
  partialMatches: Array<{keyword: string; similarity: number}>;
  
  // Categorized skills
  requiredSkills: string[];
  preferredSkills: string[];
  certifications: string[];
  
  // Multiple match scores
  overallMatchScore: number;
  skillMatchScore: number;
  experienceMatchScore: number;
  
  // AI-generated suggestions (minimal API usage)
  suggestions: string[];
  bulletPoints: string[];
  
  // Processing metadata
  processingTime: number;
  localProcessingSteps: string[];
  aiTokensUsed?: number;
  estimatedCost?: number;
}

// Resume library management
export interface ResumeLibraryItem {
  id: string;
  filename: string;
  fileType: string;
  extractedSkills: string[];
  compressedProfile: string;
  isActive: boolean;
  uploadedAt: string;
  processedAt?: string;
}

// Skill matching interface
export interface SkillMatch {
  skill: string;
  category: string;
  proficiencyLevel?: string;
  yearsExperience?: number;
  matchType: 'exact' | 'partial' | 'missing';
  similarity?: number;
  suggestions?: string[];
}

// Legacy compatibility - keeping original types for existing components
export interface ResumeAnalysisResult {
  jobKeywords: string[];
  resumeKeywords: string[];
  missingKeywords: string[];
  matchingKeywords: string[];
  matchScore: number;
  suggestions: string[];
}