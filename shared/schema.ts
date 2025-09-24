import { sql } from "drizzle-orm";
import { pgTable, text, varchar, json, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const resumeFiles = pgTable("resume_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  filename: text("filename").notNull(),
  content: text("content").notNull(),
  fileType: text("file_type").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
});

export const jobAnalyses = pgTable("job_analyses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobDescription: text("job_description").notNull(),
  resumeFileId: varchar("resume_file_id").references(() => resumeFiles.id),
  extractedKeywords: json("extracted_keywords").$type<string[]>(),
  missingKeywords: json("missing_keywords").$type<string[]>(),
  suggestions: json("suggestions").$type<string[]>(),
  matchScore: text("match_score"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertResumeFileSchema = createInsertSchema(resumeFiles).omit({
  id: true,
  uploadedAt: true,
});

export const insertJobAnalysisSchema = createInsertSchema(jobAnalyses).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type ResumeFile = typeof resumeFiles.$inferSelect;
export type InsertResumeFile = z.infer<typeof insertResumeFileSchema>;
export type JobAnalysis = typeof jobAnalyses.$inferSelect;
export type InsertJobAnalysis = z.infer<typeof insertJobAnalysisSchema>;

// Frontend types for components
export interface KeywordAnalysis {
  keyword: string;
  found: boolean;
  frequency?: number;
}

export interface ResumeAnalysisResult {
  jobKeywords: string[];
  resumeKeywords: string[];
  missingKeywords: string[];
  matchingKeywords: string[];
  matchScore: number;
  suggestions: string[];
}