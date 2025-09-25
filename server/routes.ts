import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { z } from "zod";
import { storage } from "./storage";
import { FileProcessor } from "./fileProcessing";
import { NLPProcessor } from "./nlpProcessor";

// Configure multer for file uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { 
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 5 // Max 5 files per upload
  }
});

// Request validation schemas
const jobAnalysisSchema = z.object({
  jobDescription: z.string().min(50, "Job description must be at least 50 characters"),
  jobTitle: z.string().optional(),
  resumeFileIds: z.array(z.string()).min(1, "At least one resume file must be selected"),
});

const resumeUpdateSchema = z.object({
  isActive: z.boolean().optional(),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Temporary user ID for demo (in production, use proper authentication)
  const DEMO_USER_ID = "demo-user";

  // Resume Library Management Routes

  // Upload resume files (multiple formats)
  app.post('/api/resume/upload', upload.array('files', 5), async (req, res) => {
    try {
      if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
        return res.status(400).json({ error: 'No files uploaded' });
      }

      const uploadResults = [];
      
      for (const file of req.files) {
        // Validate file format and size
        FileProcessor.validateFile(file.buffer, file.originalname);
        
        // Extract text from file
        const extractedText = await FileProcessor.extractTextFromFile(
          file.buffer, 
          file.originalname
        );
        
        // Check if we've processed this content before using content hash (cost optimization)
        const contentHash = FileProcessor.generateContentHash(extractedText);
        console.log(`Content hash for ${file.originalname}: ${contentHash.substring(0, 8)}...`);
        
        const existingFile = await storage.findResumeByContentHash(DEMO_USER_ID, contentHash);
        
        if (existingFile) {
          console.log(`Found existing content, reusing processing for ${file.originalname}`);
          
          // Reactivate the existing file and update filename if different
          await storage.reactivateResumeFile(existingFile.id);
          
          // Get skill categories from stored skill profiles
          const skillProfiles = await storage.getSkillProfilesByResumeId(existingFile.id);
          const skillCategories = skillProfiles.reduce((acc, profile) => {
            if (!acc[profile.skillCategory || 'unknown']) {
              acc[profile.skillCategory || 'unknown'] = [];
            }
            acc[profile.skillCategory || 'unknown'].push(profile.skillName);
            return acc;
          }, {} as Record<string, string[]>);
          
          uploadResults.push({
            id: existingFile.id,
            filename: file.originalname,
            extractedSkills: existingFile.extractedSkills || [],
            skillCategories,
            status: 'reactivated'
          });
          continue;
        }
        
        console.log(`Processing new file: ${file.originalname}`);
        
        // Extract skills and compress work experience
        const skillData = FileProcessor.extractSkills(extractedText);
        const skills = skillData.skills;
        const categories = skillData.categories;
        const compressedProfile = FileProcessor.compressWorkExperience(extractedText);
        
        // Generate embedding
        const embedding = await FileProcessor.generateEmbedding(extractedText);
        
        // Store in database with content hash
        const resumeFile = await storage.createResumeFile({
          userId: DEMO_USER_ID,
          filename: file.originalname,
          content: extractedText,
          contentHash,
          fileType: file.mimetype,
          extractedSkills: skills,
          compressedProfile,
          embedding,
        });
        
        // Store skill profiles
        for (const [category, skillList] of Object.entries(categories)) {
          for (const skill of skillList) {
            await storage.createSkillProfile({
              resumeFileId: resumeFile.id,
              skillCategory: category,
              skillName: skill,
              proficiencyLevel: null,
              yearsExperience: null,
              contextDescription: null,
            });
          }
        }
        
        // Store embedding for similarity search
        await storage.storeEmbedding({
          contentType: 'resume',
          contentId: resumeFile.id,
          textContent: extractedText,
          embedding,
          metadata: {
            filename: file.originalname,
            fileType: file.mimetype,
            skillCount: skills.length.toString()
          } as Record<string, any>
        });
        
        uploadResults.push({
          id: resumeFile.id,
          filename: file.originalname,
          extractedSkills: skills,
          skillCategories: categories,
          status: 'success'
        });
      }
      
      res.json({
        message: 'Files uploaded and processed successfully',
        results: uploadResults
      });
      
    } catch (error) {
      console.error('File upload error:', error);
      res.status(400).json({ 
        error: error instanceof Error ? error.message : 'File processing failed' 
      });
    }
  });

  // Get user's resume library
  app.get('/api/resume/library', async (req, res) => {
    try {
      const resumeLibrary = await storage.getUserResumeFiles(DEMO_USER_ID);
      res.json(resumeLibrary);
    } catch (error) {
      console.error('Resume library error:', error);
      res.status(500).json({ error: 'Failed to fetch resume library' });
    }
  });

  // Get specific resume file details
  app.get('/api/resume/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const resumeFile = await storage.getResumeFile(id);
      
      if (!resumeFile) {
        return res.status(404).json({ error: 'Resume file not found' });
      }
      
      // Get associated skill profiles
      const skillProfiles = await storage.getSkillProfilesByResumeId(id);
      
      res.json({
        ...resumeFile,
        skillProfiles
      });
    } catch (error) {
      console.error('Resume fetch error:', error);
      res.status(500).json({ error: 'Failed to fetch resume details' });
    }
  });

  // Update resume file (activate/deactivate)
  app.patch('/api/resume/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = resumeUpdateSchema.parse(req.body);
      
      if (updateData.isActive === false) {
        await storage.deactivateResumeFile(id);
      }
      
      res.json({ message: 'Resume updated successfully' });
    } catch (error) {
      console.error('Resume update error:', error);
      res.status(400).json({ error: 'Failed to update resume' });
    }
  });

  // Job Analysis Routes (Cost-Optimized)

  // Analyze job description vs resume (local processing + minimal AI)
  app.post('/api/analyze/job', async (req, res) => {
    try {
      const analysisData = jobAnalysisSchema.parse(req.body);
      const startTime = Date.now();
      
      // Step 1: Local NLP processing (NO AI COST)
      const jobText = analysisData.jobDescription;
      const contentHash = NLPProcessor.generateContentHash(jobText);
      
      // Check cache first to avoid redundant processing (cost optimization)
      let cachedKeywords = await storage.getCachedKeywords(contentHash);
      let jobKeywords: string[];
      let skillKeywords: Array<{keyword: string; category: string}>;
      
      if (cachedKeywords && cachedKeywords.extractedKeywords) {
        console.log(`Using cached keyword extraction for job (hash: ${contentHash.substring(0, 8)}...)`);
        jobKeywords = cachedKeywords.extractedKeywords;
        
        // Reconstruct skill keywords from cached categories
        skillKeywords = [];
        if (cachedKeywords.skillCategories) {
          for (const [category, skills] of Object.entries(cachedKeywords.skillCategories)) {
            skills.forEach(skill => {
              skillKeywords.push({ keyword: skill, category });
            });
          }
        }
      } else {
        console.log(`Performing local NLP analysis for job (hash: ${contentHash.substring(0, 8)}...)`);
        const extracted = NLPProcessor.extractKeywords(jobText, { maxKeywords: 100 });
        jobKeywords = extracted.keywords;
        skillKeywords = extracted.skillKeywords;
        
        // Cache the results to avoid future reprocessing
        await storage.setCachedKeywords({
          contentHash,
          extractedKeywords: jobKeywords,
          skillCategories: skillKeywords.reduce((acc, skill) => {
            if (!acc[skill.category]) acc[skill.category] = [];
            acc[skill.category].push(skill.keyword);
            return acc;
          }, {} as Record<string, string[]>),
          processingMethod: 'local-nlp'
        });
        console.log(`Cached keyword extraction results for future use`);
      }
      
      // Extract job metadata
      const jobMetadata = NLPProcessor.extractJobMetadata(jobText);
      
      // Categorize job requirements
      const requirements = NLPProcessor.categorizeJobRequirements(jobText);
      
      // Step 2: Compare with resume(s) (NO AI COST)
      const resumeFiles = await Promise.all(
        analysisData.resumeFileIds.map(id => storage.getResumeFile(id))
      );
      
      const validResumes = resumeFiles.filter(r => r !== undefined);
      if (validResumes.length === 0) {
        return res.status(400).json({ error: 'No valid resume files found' });
      }
      
      // Combine all resume keywords
      const allResumeKeywords = validResumes.reduce((acc: string[], resume) => {
        if (resume!.extractedSkills) {
          acc.push(...resume!.extractedSkills);
        }
        return acc;
      }, []);
      
      // Compare keywords (local processing, no AI cost)
      const comparison = NLPProcessor.compareKeywords(jobKeywords, allResumeKeywords);
      
      // Step 3: Generate AI suggestions ONLY (MINIMAL AI COST)
      const suggestions: string[] = [];
      const bulletPoints: string[] = [];
      let aiProcessingCost = 0;
      
      if (comparison.missingKeywords.length > 0) {
        try {
          // This is where we'll use Perplexity API (only for bullet point generation)
          // For now, generate placeholder suggestions
          const topMissingSkills = comparison.missingKeywords.slice(0, 5);
          
          for (const skill of topMissingSkills) {
            suggestions.push(`Consider adding experience with ${skill} to your resume`);
            bulletPoints.push(
              `Collaborated on projects utilizing ${skill} to deliver scalable solutions and improve system performance`
            );
          }
          
          // TODO: Replace with actual Perplexity API call
          // aiProcessingCost = await generateBulletPointsWithAI(topMissingSkills);
        } catch (aiError) {
          console.warn('AI bullet point generation failed, using fallback:', aiError);
        }
      }
      
      // Store analysis results
      const analysis = await storage.createJobAnalysis({
        userId: DEMO_USER_ID,
        jobTitle: analysisData.jobTitle || jobMetadata.jobTitle || null,
        jobDescription: jobText,
        resumeFileIds: analysisData.resumeFileIds,
        extractedKeywords: jobKeywords,
        requiredSkills: requirements.required,
        preferredSkills: requirements.preferred,
        certifications: requirements.certifications,
        matchingKeywords: comparison.exactMatches,
        missingKeywords: comparison.missingKeywords,
        partialMatches: comparison.partialMatches,
        overallMatchScore: comparison.matchScore,
        skillMatchScore: null,
        experienceMatchScore: null,
        suggestions,
        suggestedBulletPoints: bulletPoints,
        aiProcessingCost
      });
      
      const processingTime = Date.now() - startTime;
      
      // Return enhanced analysis result
      res.json({
        analysisId: analysis.id,
        jobTitle: analysis.jobTitle,
        jobKeywords,
        resumeKeywords: allResumeKeywords,
        missingKeywords: comparison.missingKeywords,
        matchingKeywords: comparison.exactMatches,
        partialMatches: comparison.partialMatches,
        requiredSkills: requirements.required,
        preferredSkills: requirements.preferred,
        certifications: requirements.certifications,
        overallMatchScore: comparison.matchScore,
        skillMatchScore: 0,
        experienceMatchScore: 0,
        suggestions,
        bulletPoints,
        processingTime,
        localProcessingSteps: [
          'Extracted keywords using local NLP',
          'Categorized job requirements',
          'Compared with resume skills',
          'Generated similarity scores'
        ],
        aiTokensUsed: 0, // Only used for bullet points
        estimatedCost: aiProcessingCost
      });
      
    } catch (error) {
      console.error('Job analysis error:', error);
      res.status(400).json({ 
        error: error instanceof Error ? error.message : 'Analysis failed' 
      });
    }
  });

  // Get analysis history
  app.get('/api/analyze/history', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const analyses = await storage.getUserJobAnalyses(DEMO_USER_ID, limit);
      res.json(analyses);
    } catch (error) {
      console.error('Analysis history error:', error);
      res.status(500).json({ error: 'Failed to fetch analysis history' });
    }
  });

  // Get specific analysis
  app.get('/api/analyze/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const analysis = await storage.getJobAnalysis(id);
      
      if (!analysis) {
        return res.status(404).json({ error: 'Analysis not found' });
      }
      
      res.json(analysis);
    } catch (error) {
      console.error('Analysis fetch error:', error);
      res.status(500).json({ error: 'Failed to fetch analysis' });
    }
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ 
      status: 'healthy', 
      timestamp: new Date().toISOString(),
      features: {
        fileUpload: true,
        localNLP: true,
        vectorSearch: true,
        aiGeneration: true,
        resumeLibrary: true
      }
    });
  });

  const httpServer = createServer(app);
  return httpServer;
}