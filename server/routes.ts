import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { z } from "zod";
import { storage } from "./storage";
import { FileProcessor } from "./fileProcessing";
import { NLPProcessor } from "./nlpProcessor";
import { callGeminiAnalysis } from './geminiUtils'; 

import { Router } from 'express'



const router = Router();
// ... (你的履歷上傳路由)

// // ⚡️ 核心修正：新增 Job Analysis 路由
// router.post('/api/analyze/job', async (req, res) => {
    
//     // // 【A. 偵錯點】先打印請求體，確保 Express 成功解析 JSON
//     // console.log('--- JOB ANALYSIS PAYLOAD RECEIVED ---');
//     // console.log('Body received:', req.body); 

//      const { jobText } = req.body; 

//     // // 【B. 驗證與錯誤處理】
//     // if (!jobText || typeof jobText !== 'string' || jobText.trim() === '') {
//     //     console.error('JobText is missing or empty! Returning 400.');
//     //     // 確保輸入文本不為空
//     //     return res.status(400).json({ error: "Job text is required." });
//     // }
    
//     // 【C. 執行 AI 分析】
//     try {

//         // 1. 解析 Job Analysis 專用 Schema
//         // 這裡我們假設前端發送的鍵名是 jobText
//         const { jobText } = JobAnalysisOnlySchema.parse(req.body); 


//         // 2. 執行 AI 分析 假設 callGeminiAnalysis 接受文本並返回分析結果
//         const analysisResult = await callGeminiAnalysis(jobText);
        
//         // 返回分析結果給前端
//         return res.json(analysisResult);
        
//     } catch (error) {
//         if (error instanceof z.ZodError) {
//          // 捕獲 Zod 錯誤並返回 400
//             console.error('Zod Validation Error:', error.issues);
//             return res.status(400).json({ errors: error.issues });
//         }
//         console.error('AI Analysis failed for job description:', error);
//         return res.status(500).json({ 
//             error: "Failed to perform AI job analysis.",
//             details: error instanceof Error ? error.message : "Internal Server Error"
//         });
//     }
// });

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
// ⚠️ 新增 Job Analysis 專用的 Schema
const JobAnalysisOnlySchema = z.object({
    jobText: z.string({
        required_error: "jobText is required"
    }).min(20, "Job text must be at least 20 characters long."),
});

const resumeUpdateSchema = z.object({
  isActive: z.boolean().optional(),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Temporary user ID for demo (in production, use proper authentication)
    console.log("🔥 ROUTES INITIALIZED: Resume and Analysis routes are active."); // <--- 新增這一行

  const DEMO_USER_ID = "demo-user";

  // Resume Library Management Routes

  // Upload resume files (multiple formats)  
  app.post('/api/resume/upload', upload.array('files', 5), async (req, res) => {
      // 🚀 新增日誌 A：檢查請求是否到達 Multer 之後
    console.log("UPLOAD START: Request successfully passed Multer."); 
    let jdKeywords: string[] = [];

    try {
      if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
        console.log("❌ UPLOAD LOG: No files uploaded."); // 🚨 Log 1: 沒有檔案
        return res.status(400).json({ error: 'No files uploaded' });
      }
        console.log("================== UPLOAD DEBUG LOG ==================");
        console.log(`✅ UPLOAD LOG: Received ${req.files.length} file(s).`); // 🚨 Log 2: 檔案數量
      const uploadResults = [];
      
      for (const file of req.files) {
          //let extractedText = ""; 
             // 🚨 Log 3: 檢查檔名和大小
             
            console.log(`  [Processing] File: ${file.originalname}, Size: ${file.size} bytes`); 
 

       
        // Validate file format and size
        FileProcessor.validateFile(file.buffer, file.originalname);
        
        // Extract text from file
        const extractedText = await FileProcessor.extractTextFromFile(
          file.buffer, 
          file.originalname
        );

                    // 2. ✅ 修正：宣告 fileHash (用於單個檔案)
            // 假設 extractedText 已經成功從 PDF/文件緩衝區中提取出來
            //const fileHash = NLPProcessor.generateContentHash(extractedText);

        
            // =======================================================
            // 🚨 Log 4: 檢查解析出的文本內容 (最關鍵的 Log) 🚨
            // =======================================================
            if (extractedText && extractedText.length > 0) {
                // 打印前 100 個字元和總長度
                const preview = extractedText.substring(0, 100).replace(/\n/g, ' ');
                console.log(`  [Extracted Text] Length: ${extractedText.length} chars`);
                console.log(`  [Extracted Text] Preview: "${preview}..."`);
            } else {
                console.log("  [Extracted Text] ⚠️ WARNING: Extracted text is empty!");
            }
            console.log("-----------------------------------------------------");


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
            //id: existingFile.id,
            id: contentHash, // 💡 確保這裡使用的是 contentHash (Map 的 Key)
            filename: file.originalname,
            extractedSkills: existingFile.extractedSkills || [],
            skillCategories,
            status: 'reactivated'
          });
          continue;


          // 這是你在路由處理函式結尾需要修改的地方
          return res.status(200).json({
              message: "Files uploaded and processed successfully",
              
              // 👈 確保這裡有 JD 相關的分析結果
              jobAnalysis: { 
                  keywords: jdKeywords,
                  // ...
              },
              results: uploadResults 
          });

        }
        
        console.log(`Processing new file: ${file.originalname}`);
        
        // Extract skills and compress work experience
        // ⚠️ 刪除或註釋這三行，讓 AI 模型負責提取技能！
        // const skillData = FileProcessor.extractSkills(extractedText);
        // const skills = skillData.skills;
        // const categories = skillData.categories;


        // 2. 引入 AI 提取邏輯
        console.log("🤖 Calling AI for detailed skill extraction...");
        // 假設 NLPProcessor 內部包含呼叫 Gemini 的邏輯 (使用 extractedText 或 compressedProfile)
        // 註：如果你的 AI 呼叫是 callGeminiAnalysis，請使用它並調整返回結構
        //const analysisResult = await NLPProcessor.extractSkillsWithAI(extractedText); 
        //const skills = analysisResult.skills; 
        //const categories = analysisResult.categories; 
       // 🚨 關鍵修改：使用 AI 進行提取
        const { skills, categories, experienceSummary } = await NLPProcessor.extractSkillsWithAI(extractedText);
        // 🚀 關鍵檢查點：確認 AI 結果
        console.log("--- 🤖 AI Extraction Result Check ---");
        console.log("AI Extracted Skills Count:", skills.length);
        console.log("First 5 Skills:", skills.slice(0, 5)); // 檢查前 5 個技能是否為您期望的動態結果
        console.log("-------------------------------------");

        // uploadResults.push({
        //     id: fileHash,
        //     filename: file.originalname,
        //     // ... 其他文件元數據 (如 size, mimetype)
            
        //     // ⚡️ 確保分析結果在這裡
        //     analysisResult: { 
        //         skills: skills,
        //         categories: categories,
        //         experienceSummary: experienceSummary,
        //         // 如果你的 routes.ts 還有其他需要返回的數據，也請在這裡添加
        //     }
        // });

        const compressedProfile = FileProcessor.compressWorkExperience(extractedText);
        
        // Generate embedding
        const embedding = await FileProcessor.generateEmbedding(extractedText);
        // 資料庫寫入邏輯 (約 119 行)

        // Store in database with content hash
        const resumeFile = await storage.createResumeFile({
          userId: DEMO_USER_ID,
          filename: file.originalname,
          content: extractedText,
          contentHash,
          fileType: file.mimetype,
          extractedSkills: skills, //❌ 將硬編碼結果存入 extractedSkills 欄位 // ✅ 現在存儲的是 AI 提取的技能
          compressedProfile,
          embedding,
        });
        
        // Store skill profiles
        for (const [category, skillList] of Object.entries(categories)) { // ❌ 將硬編碼結果存入 skill profiles  ✅ 現在存儲的是 AI 提取的分類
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
      // server/routes.ts (在 res.json 之前)
      console.log(`[Upload Success] Final ID sent to client: ${uploadResults[0].id}`);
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
          acc.push(...resume!.extractedSkills); // 🎯 讀取並使用 extractedSkills 進行比對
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