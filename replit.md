# ResumeAI - AI-Powered Job Matching Platform

## Overview

ResumeAI is an AI-powered job seeking platform that helps users optimize their resumes for specific job opportunities. The application analyzes job descriptions, extracts key requirements, compares them against uploaded resumes, and provides actionable recommendations for improving job application success rates. The platform focuses on keyword matching, ATS (Applicant Tracking System) optimization, and generating tailored resume suggestions.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Library**: Radix UI primitives with shadcn/ui component library for consistent, accessible interface components
- **Styling**: Tailwind CSS with custom design system based on productivity tools (Linear, Notion, Asana)
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **File Upload**: React Dropzone for drag-and-drop file upload functionality

### Backend Architecture
- **Runtime**: Node.js with Express.js server framework
- **Language**: TypeScript with ES modules
- **File Processing**: Multi-format document parsing (PDF via pdf-parse, DOCX via mammoth, plain text)
- **AI/ML Processing**: Hugging Face Transformers.js for local text embeddings and NLP operations
- **Text Analysis**: Compromise.js for natural language processing and keyword extraction
- **Storage**: In-memory storage with interfaces designed for easy database integration

### Data Storage Solutions
- **Database ORM**: Drizzle with PostgreSQL schema definitions
- **Current Implementation**: In-memory storage with full database interface preparation
- **Vector Storage**: Prepared embedding storage for semantic similarity matching
- **Session Management**: Express sessions with PostgreSQL session store (connect-pg-simple)

### File Processing Pipeline
- **Multi-format Support**: PDF, DOCX, DOC, and TXT file processing
- **Content Extraction**: Text extraction with metadata preservation
- **Duplicate Detection**: Content hashing to prevent duplicate uploads
- **Skill Extraction**: AI-powered skill identification and categorization
- **Vector Embeddings**: Text embedding generation for semantic search

### Authentication and Authorization
- **Session-based Authentication**: Traditional session management with secure cookie storage
- **User Management**: Basic user system with username/password authentication
- **File Access Control**: User-scoped file access and management

## External Dependencies

### AI and Machine Learning
- **@xenova/transformers**: Browser-compatible Transformers library for local AI processing
- **Model**: all-MiniLM-L6-v2 for text embeddings and feature extraction

### Database and Storage
- **@neondatabase/serverless**: Serverless PostgreSQL driver for cloud database connectivity
- **drizzle-orm**: Type-safe SQL query builder and ORM
- **connect-pg-simple**: PostgreSQL session store for Express sessions

### File Processing Libraries
- **pdf-parse**: PDF text extraction and parsing
- **mammoth**: Microsoft Word document (.docx) processing
- **multer**: Node.js file upload middleware with memory storage

### Natural Language Processing
- **compromise**: Client-side natural language processing for text analysis
- **Custom NLP Processor**: Local keyword extraction and skill matching system

### Development and Build Tools
- **Vite**: Fast development server and build tool with HMR support
- **esbuild**: Fast JavaScript bundler for production builds
- **TypeScript**: Static type checking and enhanced developer experience
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens

### Third-party Services (Prepared For)
- **Cloud Storage**: Infrastructure prepared for file storage services
- **External AI APIs**: Fallback options for advanced text analysis
- **Analytics**: Framework prepared for user behavior tracking
- **Email Services**: Infrastructure ready for notification systems