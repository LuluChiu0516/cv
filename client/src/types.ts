export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  status: 'uploading' | 'complete' | 'error';
  progress: number; 
  // ⚡️ 關鍵修正：新增欄位來儲存 AI 分析的結果
  // 假設後端返回的分析結果有一個 AnalysisResult 類型（你需要從後端定義中複製或參考）
  analysis?: AnalysisResult; 
}

// 假設這是您的 AnalysisResult 結構
export interface AnalysisResult {
    hardSkills: string[];
    softSkills: string[];
    summary: string;
    experienceSummary: string;
    // ... 根據你 ANALYSIS_SCHEMA 的完整結構而定
    // ... 其他屬性
}