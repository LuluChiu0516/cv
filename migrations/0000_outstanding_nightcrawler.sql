CREATE TABLE "embedding_store" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"content_type" text NOT NULL,
	"content_id" varchar NOT NULL,
	"text_content" text NOT NULL,
	"embedding" json NOT NULL,
	"metadata" json,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "job_analyses" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" varchar,
	"job_title" text,
	"job_description" text NOT NULL,
	"resume_file_ids" json,
	"extracted_keywords" json,
	"required_skills" json,
	"preferred_skills" json,
	"certifications" json,
	"matching_keywords" json,
	"missing_keywords" json,
	"partial_matches" json,
	"overall_match_score" real,
	"skill_match_score" real,
	"experience_match_score" real,
	"suggestions" json,
	"suggested_bullet_points" json,
	"ai_processing_cost" real,
	"created_at" timestamp DEFAULT now(),
	"processed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "keyword_cache" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"content_hash" text NOT NULL,
	"extracted_keywords" json,
	"skill_categories" json,
	"processing_method" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "keyword_cache_content_hash_unique" UNIQUE("content_hash")
);
--> statement-breakpoint
CREATE TABLE "resume_files" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" varchar,
	"filename" text NOT NULL,
	"content" text NOT NULL,
	"content_hash" text NOT NULL,
	"file_type" text NOT NULL,
	"extracted_skills" json,
	"compressed_profile" text,
	"embedding" json,
	"is_active" boolean DEFAULT true,
	"uploaded_at" timestamp DEFAULT now(),
	"processed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "skill_profiles" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"resume_file_id" varchar,
	"skill_category" text NOT NULL,
	"skill_name" text NOT NULL,
	"proficiency_level" text,
	"years_experience" integer,
	"context_description" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "job_analyses" ADD CONSTRAINT "job_analyses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resume_files" ADD CONSTRAINT "resume_files_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skill_profiles" ADD CONSTRAINT "skill_profiles_resume_file_id_resume_files_id_fk" FOREIGN KEY ("resume_file_id") REFERENCES "public"."resume_files"("id") ON DELETE no action ON UPDATE no action;