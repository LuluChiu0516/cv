// 假設您在應用程式的某處定義了這個函式 (例如：geminiUtils.ts)
import { GoogleGenAI } from "@google/genai";
import { log } from "./vite"; 
// 💡 導入後端自己的類型定義
import { AnalysisResult, JDExtractionResult, AnalysisMode, QualitativeReport, /* ... schemas */  } from './types';
// 確保所有的類型和 SCHEMA 常量都從 TYPES.ts 導入
// import { 
//     AnalysisResult, 
//     JDExtractionResult, 
//     AnalysisMode,
//     // ⚡️ 關鍵修復：這裡必須導入三個 SCHEMA 變數
//     SKILL_EXTRACTION_SCHEMA, 
//     JD_EXTRACTION_SCHEMA,           
//     QUALITATIVE_ANALYSIS_SCHEMA     
// } from './types'; // 或 './types' (取決於你前面修正的大小寫)

// 定義分析模式，讓 callGeminiAnalysis 知道這次要做什麼
//export type AnalysisMode = 'JD_EXTRACTION' | 'QUALITATIVE_ANALYSIS';


//const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "YOUR_FALLBACK_KEY";
//const ai = new GoogleGenAI(GEMINI_API_KEY);
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }); 


// // 假設這是您的 AnalysisResult 結構
// export interface AnalysisResult {
//     hardSkills: string[];
//     softSkills: string[];
//     summary: string;
//     experienceSummary: string;
//     // ... 根據你 ANALYSIS_SCHEMA 的完整結構而定
//     // ... 其他屬性
// }

const SKILL_EXTRACTION_SCHEMA = {
    type: "object",
    properties: {
        hardSkills: {
            type: "array",
            description: "List all technical and hard skills mentioned in the document, like programming languages, frameworks, and tools.",
            items: { type: "string" }
        },
        softSkills: {
            type: "array",
            description: "List all soft skills, management skills, and business traits mentioned.",
            items: { type: "string" }
        }
    },
    required: ["hardSkills", "softSkills"]
};

// --- 新增：動態建構 Prompt 和 Schema 的邏輯 ---
function buildAnalysisPayload(
    jdText: string, 
    resumeText: string | null, 
    mode: AnalysisMode
) {
    let prompt: string;
    let schema: any; // 根據你的 API 結構，這裡可能是 object 或 Schema 類型

    if (mode === 'JD_EXTRACTION') {
        prompt = `你是 HR 招聘分析師和 NLP 專家。請嚴格分析以下 Job Description。提取高權重的 hardSkills, softSkills, 和 roleSpecificPhrases。請忽略所有雜訊詞彙。
            Job Description 文本:
            ---
            ${jdText}
            ---`;
        schema = JD_EXTRACTION_SCHEMA; // 假設這是為 JDExtractionResult 設計的 Schema
    
    } else if (mode === 'QUALITATIVE_ANALYSIS') {
        prompt = `請比較 Job Description 和 Resume 的內容，提供總結、優勢/劣勢和優化建議。
            輸出必須包含 matchConfidenceScore (0-100)。
            Job Description: ${jdText}\nResume: ${resumeText}`;
        schema = QUALITATIVE_ANALYSIS_SCHEMA; // 假設這是為 AnalysisResult 設計的 Schema
        
    } else { // 這是你原有的，單純提取技能的模式
        prompt = `Analyze the following text. Extract all hard and soft skills found in the text. Return the result strictly in JSON format according to the provided schema.
            Document Text:
            ---
            ${jdText || resumeText}
            ---
            `;
        schema = SKILL_EXTRACTION_SCHEMA; // 你原有的 SKILL_EXTRACTION_SCHEMA
    }

    return { prompt, schema };
}
// ---------------------------------------------

// export async function callGeminiAnalysis(text: string): Promise<AnalysisResult> {
//     const prompt = `Analyze the following resume or job description text. Extract all hard and soft skills found in the text. Return the result strictly in JSON format according to the provided schema.

//     Document Text:
//     ---
//     ${text}
//     ---
//     `;

//     try {
//         const response = await ai.models.generateContent({
//             model: "gemini-2.5-flash",
//             contents: [prompt],
//             config: {
//                 responseMimeType: "application/json",
//                 responseSchema: SKILL_EXTRACTION_SCHEMA,
//             }
//         });

//     // 🚀 核心修正：將 Gemini 的原始輸出打印到控制台
//     // console.log('--- 🤖 Gemini 原始輸出 (Raw Response) ---');
//     // console.log(response.text); // 打印模型的純文字結果
//     // console.log('---------------------------------------------');

//         // Gemini 應返回一個符合 JSON 結構的字串
//         const jsonText = response.text.trim();
//         return JSON.parse(jsonText) as AnalysisResult;

//     } catch (error) {
//         console.error("Gemini Analysis Failed:", error);
//         // Fallback: 如果 AI 呼叫失敗，返回一個空物件
//         return { hardSkills: [], softSkills: [] } as AnalysisResult;
//     }
// }

// 核心函式修改：接受三個參數，並返回一個聯合類型
export async function callGeminiAnalysis(
    jdText: string, 
    resumeText: string | null = null, 
    mode: AnalysisMode = 'SKILL_EXTRACTION'
): Promise<JDExtractionResult | AnalysisResult | QualitativeReport> { 
    
    // 檢查基本輸入
    if (!jdText && !resumeText) {
        throw new Error("Both JD text and Resume text cannot be empty.");
    }
    
    const { prompt, schema } = buildAnalysisPayload(jdText, resumeText, mode);

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [prompt],
            config: {
                responseMimeType: "application/json",
                responseSchema: schema, // ⚡️ 動態使用 Schema
            }
        });

            // ⚡️ 關鍵修復：檢查 response.text 是否存在
        if (!response.text) {
            // 如果沒有文本，則拋出錯誤，讓 catch 區塊處理
            console.error("Gemini API returned an empty text response.");
            throw new Error("Empty text response from Gemini API.");
        }
        // 打印原始輸出，用於除錯
        console.log(`--- 🤖 Gemini 原始輸出 (${mode}) ---`);
        console.log(response.text);
        console.log('---------------------------------------------');

        const jsonText = response.text.trim();
        const parsedResult = JSON.parse(jsonText);

        // ⚡️ 根據 mode 返回對應的類型
        if (mode === 'JD_EXTRACTION') {
            return parsedResult as JDExtractionResult;
        } 
        // 假設 'QUALITATIVE_ANALYSIS' 和你原有的 'SKILL_EXTRACTION' 都返回 AnalysisResult
        // ⚡️ 區分 QualitativeReport 和 AnalysisResult (技能提取)
        if (mode === 'QUALITATIVE_ANALYSIS') {
            return parsedResult as QualitativeReport;
        }
        // 預設返回 AnalysisResult (技能提取)
        return parsedResult as AnalysisResult; 

    } catch (error) {
        console.error(`Gemini Analysis Failed for mode ${mode}:`, error);
        
        // 處理 fallback 邏輯
        if (mode === 'JD_EXTRACTION') {
            return { extractedKeywords: { hardSkills: [], softSkills: [], roleSpecificPhrases: [] } } as JDExtractionResult;
        }
        
        // ⚡️ 修復：定性分析和技能提取的 fallback 必須不同
        if (mode === 'QUALITATIVE_ANALYSIS') {
            // 返回 QualitativeReport 的 fallback
            return { summary: "Analysis Failed.", recommendations: [], matchConfidenceScore: 0 } as QualitativeReport;
        }
        
        // 技能提取 (AnalysisResult) 的 fallbac       return { hardSkills: [], softSkills: [], experienceSummary: "" } as AnalysisResult; // ⚡️ 確保包含所有 AnalysisResult 屬性    }
    }
}

const apiKey = typeof __api_key !== 'undefined' 
    ? __api_key 
    : process.env.GEMINI_API_KEY || "";

// Gemini API URL
const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

// 🚀 關鍵檢查點：確認 API Key 是否被載入
if (apiKey.length > 5) {
    // 只顯示 Key 的前 5 個字符，保護完整 Key
    log(`[Config Check] Gemini API Key loaded. Starts with: **${apiKey.substring(0, 5)}...**`);
} else {
    // 如果 Key 太短或為空，發出警報
    log(`[Config Check] ⚠️ **Gemini API Key missing or too short!** Length: ${apiKey.length}.`);
}


function buildPrompt(jobDescription: string, resumeText: string | null, mode: AnalysisMode): string {
    
    if (mode === 'JD_EXTRACTION') {
        // *** 通用 JD 提取 Prompt ***
        return `你是 HR 招聘分析師和 NLP 專家。請嚴格分析以下 Job Description。
                提取高權重的 hardSkills, softSkills, 和 roleSpecificPhrases。
                輸出格式必須是單一 JSON：{"extractedKeywords": {"hardSkills": [], "softSkills": [], "roleSpecificPhrases": []}}
                Job Description 文本: ${jobDescription}`;

    } else if (mode === 'QUALITATIVE_ANALYSIS') {
        // *** 原有定性分析 Prompt ***
        return `請比較 Job Description 和 Resume 的內容，提供總結、優勢/劣勢和優化建議。
                輸出格式必須是單一 JSON：{"summary": "...", "recommendations": ["..."], "matchConfidenceScore": ...}
                Job Description: ${jobDescription}\nResume: ${resumeText}`;
    }
    return ""; // 確保返回一個字串
}


// /**
//  * @description 呼叫 Gemini 模型進行結構化履歷分析
//  * @param resumeText 從履歷中提取的純文字內容
//  * @returns 結構化的 JSON 分析結果 (AnalysisResult)
//  */

// export async function callGeminiAnalysis(resumeText: string): Promise<AnalysisResult> {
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
// } * */

// export const SKILL_EXTRACTION_SCHEMA = {
//      type: "OBJECT",
//      properties: {
//          summary: { type: "STRING", description: "用一句話總結此履歷的亮點和核心能力。" },
//          hardSkills: {
//              type: "ARRAY",
//              items: { type: "STRING" },
//              description: "從履歷中提取所有技術和硬技能。"
//          },
//          softSkills: {
//              type: "ARRAY",
//              items: { type: "STRING" },
//              description: "從履歷中提取所有軟技能（例如：領導力、溝通、協作）。"
//          },
//         experienceSummary: { type: "STRING", description: "基於工作經歷，對應徵者的專業背景進行簡要評估。" }
//      },
//      required: ["summary", "hardSkills", "softSkills", "experienceSummary"]
//  }; 