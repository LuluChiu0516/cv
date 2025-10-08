// 這是後端 API 呼叫的結果類型，必須與你的 ANALYSIS_SCHEMA 結構嚴格匹配！
export interface AnalysisResult {
    summary: string;
    hardSkills: string[];
    softSkills: string[];
    experienceSummary: string;
}


// 2. ⚡️ 類型二：QualitativeReport - 專門用於【定性報告】的結果
//    （當 mode 為 'QUALITATIVE_ANALYSIS' 時使用）
export interface QualitativeReport {
    summary: string;
    recommendations: string[];
    matchConfidenceScore: number;
    // 這裡只保留報告相關的屬性
}



// // 原有的 (或假設原有的) 類型:
// export interface AnalysisResult {
//     summary: string;
//     recommendations: string[];
//     matchConfidenceScore: number; // 0-100
//     // ... 其他定性分析欄位
// }

// 1. 新增: 通用關鍵字的三類結構
export interface ExtractedKeywords {
    hardSkills: string[];          // 技術、工具、模組 (e.g., Python, FICO, Scrum)
    softSkills: string[];          // 軟技能 (e.g., Leadership, Communication)
    roleSpecificPhrases: string[]; // 職位特有的高權重短語 (e.g., Post Go-Live Support, Budget Forecasting)
}

// 2. 新增: JD 提取的最終結果介面 (用於從 Gemini 接收結構化關鍵字)
export interface JDExtractionResult {
    extractedKeywords: ExtractedKeywords;
}

// 3. 新增: 定義分析模式，讓函式知道這次要做什麼
// 將 'SKILL_EXTRACTION' 加入合法的 AnalysisMode 清單中
export type AnalysisMode = 
    'JD_EXTRACTION' |             // 新增：用於提取 JD 的通用關鍵字
    'QUALITATIVE_ANALYSIS' |      // 新增：用於 JD vs 履歷的定性分析報告
    'SKILL_EXTRACTION';           // ⚡️ 修復：用於提取單一文本（履歷或 JD）的硬技能/軟技能



// --- 1. JD 關鍵字提取的 Schema (對應 JDExtractionResult 類型) ---
export const JD_EXTRACTION_SCHEMA = {
    type: "object",
    properties: {
        extractedKeywords: {
            type: "object",
            properties: {
                hardSkills: {
                    type: "array",
                    items: { type: "string" },
                    description: "Specific technical skills, tools, or methodologies (e.g., Python, AWS, SAP FICO)."
                },
                softSkills: {
                    type: "array",
                    items: { type: "string" },
                    description: "General communication, management, or personal traits (e.g., Leadership, Communication, Problem-Solving)."
                },
                roleSpecificPhrases: {
                    type: "array",
                    items: { type: "string" },
                    description: "High-weight phrases unique to the role's duties (e.g., Post Go-Live Support, Customer Acquisition, Budget Forecasting)."
                }
            },
            required: ["hardSkills", "softSkills", "roleSpecificPhrases"]
        }
    },
    required: ["extractedKeywords"]
};

// --- 2. 定性分析的 Schema (對應 AnalysisResult 類型) ---
// 注意：如果你的 AnalysisResult 結構更複雜，請調整此處
export const QUALITATIVE_ANALYSIS_SCHEMA = {
    type: "object",
    properties: {
        summary: {
            type: "string",
            description: "A summary of the candidate's fit for the job description."
        },
        recommendations: {
            type: "array",
            items: { type: "string" },
            description: "Specific suggestions for resume improvement or hiring decision-makers."
        },
        matchConfidenceScore: {
            type: "number",
            description: "An overall soft match score from 0 to 100 based on qualitative judgment."
        }
    },
    required: ["summary", "recommendations", "matchConfidenceScore"]
};

export const SKILL_EXTRACTION_SCHEMA = { 
    type: "object",
    // ... 你的技能提取 Schema 內容
};




