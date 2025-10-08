// 導入 dotenv/config 讓 Node.js 在啟動時自動載入 .env 檔案中的變數
import 'dotenv/config'; 
import express, { type Request, Response, NextFunction } from "express";
import bodyParser from 'body-parser'; 
import * as path from 'path';
import * as url from 'url';
// ⚠️ 刪除 Multer, crypto, FileProcessor 導入
// ⚠️ 刪除 types 的導入
//import multer from 'multer';
//import * as crypto from 'crypto'; // 確保 crypto 模組被正確導入
//import { FileProcessor } from './fileProcessing';
import { setupVite, serveStatic, log } from "./vite";
//import { type AnalysisResult } from './types'; 
import { registerRoutes } from './routes'; 


// ESM-compatible __dirname calculation
const __dirname = path.dirname(url.fileURLToPath(import.meta.url));

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));



// 刪除所有關於 API Key 的邏輯（應該放在一個 config 檔或 geminiUtils.ts）
// 刪除所有關於 Multer 的邏輯
// 刪除 callGeminiAnalysis 及其 SCHEMA 
// 刪除底部的 API 路由 app.post('/api/resume/upload', ... )


// 刪除這行，避免它與 routes.ts 中的 Multer 衝突
//const upload = multer({ storage: multer.memoryStorage() });

// --- Gemini API 輔助函式 ---


// 刪除整個 ANALYSIS_SCHEMA 物件
// 刪除整個 async function callGeminiAnalysis(resumeText: string): Promise<AnalysisResult> { ... } 函式

/* const ANALYSIS_SCHEMA = {
    type: "OBJECT",
    properties: {
        summary: { type: "STRING", description: "用一句話總結此履歷的亮點和核心能力。" },
        hardSkills: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "從履歷中提取所有技術和硬技能。"
        },
        softSkills: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "從履歷中提取所有軟技能（例如：領導力、溝通、協作）。"
        },
        experienceSummary: { type: "STRING", description: "基於工作經歷，對應徵者的專業背景進行簡要評估。" }
    },
    required: ["summary", "hardSkills", "softSkills", "experienceSummary"]
};

// /**
//  * @description 呼叫 Gemini 模型進行結構化履歷分析
//  * @param resumeText 從履歷中提取的純文字內容
//  * @returns 結構化的 JSON 分析結果 (AnalysisResult)
//  */
// async function callGeminiAnalysis(resumeText: string): Promise<AnalysisResult> {
//     log("[Gemini] Preparing for analysis...");

//     // 🚨 關鍵檢查：如果 Key 仍然缺失，直接拋出錯誤
//     if (!apiKey) {
//         console.error("[FATAL ERROR] Gemini API Key is missing. Check .env file or environment setup.");
//         throw new Error("Gemini API Key is missing. Check environment setup.");
//     }
    
//     const systemPrompt = `你是一位專業的人力資源分析師。你的任務是從提供的履歷文本中，提取關鍵資訊並將其格式化為嚴格的 JSON 結構。請專注於提取並生成高品質、準確的分析。`;
//     const userQuery = `請分析以下履歷文本，並根據要求的 JSON 結構輸出結果：\n\n--- 履歷文本開始 ---\n${resumeText}`;

//     const payload = {
//         contents: [{ parts: [{ text: userQuery }] }],
//     // 暫時移除或註釋此行：
//     // tools: [{ "google_search": {} }],
//         systemInstruction: {
//             parts: [{ text: systemPrompt }]
//         },
//         generationConfig: {
//             responseMimeType: "application/json",
//             responseSchema: ANALYSIS_SCHEMA
//         }
//     };

//     // 實作指數退避策略 (Exponential Backoff) 進行 API 呼叫
//     for (let attempt = 0; attempt < 5; attempt++) {
//         try {
//             const response = await fetch(apiUrl, {
//                 method: 'POST',
//                 headers: { 'Content-Type': 'application/json' },
//                 body: JSON.stringify(payload)
//             });

//             if (!response.ok) {
//                 // 讀取響應正文以獲取詳細錯誤
//                 const errorBody = await response.text();
                
//                 // 檢查是否為可重試的狀態碼 (429 Too Many Requests 或 5xx Server Errors)
//                 if (response.status === 429 || response.status >= 500) {
//                     throw new Error(`API Error (Status ${response.status}): Retrying... Error Body: ${errorBody}`);
//                 }
                
//                 // 🚨 新增：對於 400/403 等非重試錯誤，立即拋出永久性錯誤
//                 console.error(`[Permanent API Error (Status ${response.status})] Response Body: ${errorBody}`);
//                 throw new Error(`Permanent API Error (Status ${response.status}). Key might be invalid or restricted.`);
//             }

//             const result = await response.json();
//             const jsonText = result.candidates?.[0]?.content?.parts?.[0]?.text;

//             if (!jsonText) {
//                 throw new Error("Gemini response did not contain valid JSON text.");
//             }

//             // 解析並返回 JSON 物件
//             return JSON.parse(jsonText) as AnalysisResult;

//         } catch (error) {
//             const errorMessage = error instanceof Error ? error.message : String(error);
//             console.warn(`[Gemini API] Attempt ${attempt + 1} failed.`, errorMessage);
            
//             // 如果是永久性錯誤，則不進行重試
//             if (errorMessage.includes("Permanent API Error")) {
//                 throw error;
//             }

//             if (attempt === 4) {
//                 // 最後一次嘗試失敗，拋出最終錯誤
//                 throw new Error(`Gemini API call failed after multiple retries.`);
//             }
//             // 指數退避延遲：1s, 2s, 4s, 8s...
//             const delay = Math.pow(2, attempt) * 1000;
//             await new Promise(resolve => setTimeout(resolve, delay));
//         }
//     }
    
//     // Fallback for TypeScript to satisfy return promise
//     throw new Error("Gemini API call logic finished without returning a result.");
// } */

// --- 日誌中介軟體 ---
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    // 增加 /upload 路由的日誌
    if (path === "/upload" || path === "/api/resume/upload") { 
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        // 簡化 JSON log 以保持整潔
        const logData = { ...capturedJsonResponse };
        if (logData.analysis?.summary) {
           logData.analysis = `[Analyzed: ${logData.analysis.summary.substring(0, 20)}...]`;
        } else if (logData.error) {
           logData.error = logData.error.substring(0, 50) + '...';
        }
        logLine += ` :: ${JSON.stringify(logData)}`;
      }

      if (logLine.length > 120) {
        logLine = logLine.slice(0, 117) + "…";
      }

      log(logLine);
    }
  });

  next();
});




// 假設這是您的伺服器啟動邏輯
async function startServer() {
    // 
    // 載入配置（如果需要的話，確保在路由之前）
    // await loadConfig(); 

    // 2. ⚡️ 關鍵！在這裡呼叫 registerRoutes 
    //    這會將 routes.ts 中定義的所有路徑 (包括 /api/resume/upload) 加入到 Express 應用程式中
    const httpServer = await registerRoutes(app); 

// 處理靜態檔案和 Vite HMR// 2. ⚡️ 關鍵修正：在 API 路由之後，載入前端靜態檔案服務！
     if (app.get("env") === "development") {
         // 確保 __dirname 和 path 已經被正確導入和定義
         app.use(express.static(path.join(__dirname, '..'))); 
         await setupVite(app, httpServer); 
     } else {
         serveStatic(app);
     }

    
    // 3. 檢查您是否正確監聽了 httpServer // 3. 監聽端口
    httpServer.listen(5000, () => {
        console.log(`[express] serving on port 5000`);
    });
}




startServer();


// 刪除這整個區塊：
// /* // --- API 路由定義 ---
// /**
//  * @api POST /api/resume/upload (或 /upload)
//  * 處理檔案上傳、提取文字並呼叫 AI 進行分析。
//  * * 🚨 注意：tester.html 使用 /api/resume/upload，但我們暫時也支持 /upload
//  */
// app.post('/api/resume/upload', upload.single('file'), async (req: Request, res: Response) => {
//     // 檢查檔案是否存在
//     if (!req.file) {
//         return res.status(400).json({ error: 'No file uploaded.' });
//     }

//     const file = req.file;
//     // 在 memoryStorage 中，檔案內容位於 buffer
//     const buffer = file.buffer; 
//     const filename = file.originalname;

//     try {
//         // 1. 生成檔案 ID
//         const hash = crypto.createHash('sha256').update(buffer).digest('hex');
//         log(`[File Upload] Received file: ${filename}, Size: ${buffer.length} bytes, Hash: ${hash.substring(0, 8)}`);

//         // 2. 調用 FileProcessor 進行文本提取
//         const extractedText = await FileProcessor.extractTextFromFile(buffer, filename);

//         log(`[File Processing] Extracted ${extractedText.length} characters.`);
        
//         // 檢查提取到的文字是否有效，防止 API 呼叫失敗
//         if (extractedText.trim().length < 10) {
//              throw new Error("Extracted text is too short or empty. File format might be unsupported or file is corrupted.");
//         }

//         // 3. 呼叫 Gemini 進行分析
//         const analysisResult = await callGeminiAnalysis(extractedText);

//         // 4. 返回結構化的分析結果
//         return res.json({
//             status: 'success',
//             filename: filename,
//             hash: hash,
//             analysis: analysisResult, // 返回 Gemini 的分析結果
//         });

//     } catch (error) {
//         // 處理所有錯誤（包括檔案解析和 Gemini API 錯誤）
//         const errorMessage = error instanceof Error ? error.message : 'Unknown error';
//         console.error(`[Fatal Error] Failed to process ${filename}: ${errorMessage}`);
        
//         // 返回 500 狀態碼和錯誤訊息
//         return res.status(500).json({
//             error: `Failed to process file or analyze resume: ${errorMessage}`
//         });
//     }
// }); */

// // --- 伺服器啟動邏輯 ---
// (async () => {
//     // 建立 HTTP 伺服器實例
//     const server = app.listen(); // 使用 listen() 創建伺服器實例

//     // 保留您現有的錯誤處理
//     app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
//         const status = err.status || err.statusCode || 500;
//         const message = err.message || "Internal Server Error";

//         // 在錯誤處理中介軟體中返回 JSON 響應
//         res.status(status).json({ message });
        
//         // 仍然拋出錯誤以便 Node.js 記錄
//         throw err;
//     });

    //  // 處理靜態檔案和 Vite HMR
    //  if (app.get("env") === "development") {
    //      // 🚨 修正點：強制 Express 服務專案根目錄，確保找到 tester.html
    //      app.use(express.static(path.join(__dirname, '..'))); 
    //      await setupVite(app, server);
    //  } else {
    //      serveStatic(app);
    //  }

//     // 獲取端口並啟動伺服器
//     const port = parseInt(process.env.PORT || '5000', 10);
//     server.close(() => { // 關閉 listen() 創建的伺服器
//       // 重新啟動伺服器並監聽指定端口
//       const finalServer = app.listen({
//         port,
//         host: "127.0.0.1", // 🚨 修正點：強制使用 IPv4 本地位址
//       }, () => {
//         log(`serving on port ${port}`);
//       });
//       // 替換掉舊的 server 實例
//       (global as any).server = finalServer;
//     });
    
// })();
