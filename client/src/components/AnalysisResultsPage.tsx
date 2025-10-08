// src/AnalysisResultsPage.tsx

import React from 'react';
// 引入 useLocation Hook，這是 React Router v5 接收 state 數據的關鍵
import { useLocation, Navigate } from 'react-router-dom';

// 定義數據結構的型別（可選，但強烈建議在 TypeScript 中使用）
interface AnalysisData {
  message: string;
  jobAnalysis: {
    keywords: string[];
    // ... 其他 JD 分析結果
  };
  results: Array<{
    id: string;
    fileName: string;
    status: string;
    // 這裡應該包含 Resume 分析和匹配分數
    analysisResult: {
      matchScore: number;
      // ... 其他匹配細節
    };
  }>;
}

export default function AnalysisResultsPage() {
  // 1. 使用 useLocation 取得從 navigate() 傳來的數據
  const location = useLocation();
  // location.state 包含你在 navigate('/analysis-results', { state: { analysisData: result } }) 中傳遞的物件
  const { analysisData } = location.state as { analysisData: AnalysisData };

  // 2. 數據檢查：如果沒有數據，導回 Dashboard 頁面
  if (!analysisData || !analysisData.jobAnalysis || !analysisData.results) {
    console.error('Analysis data is missing or invalid.');
    // 使用 Redirect 導航回根路徑 (Dashboard)
    return <Navigate to="/" replace />; 
  }

  // 為了簡潔，我們只顯示第一個履歷的結果
  const firstResumeResult = analysisData.results[0];
  const jobKeywords = analysisData.jobAnalysis.keywords;

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6 text-green-700">分析結果</h1>
      <p className="mb-8 text-gray-600">{analysisData.message}</p>

      {/* --- 職位描述關鍵字 --- */}
      <div className="bg-gray-100 p-4 rounded-lg shadow-md mb-8">
        <h2 className="text-xl font-semibold mb-3">職位要求關鍵字 (JD)</h2>
        <div className="flex flex-wrap gap-2">
          {jobKeywords.map((keyword, index) => (
            <span key={index} className="bg-blue-500 text-white text-sm px-3 py-1 rounded-full">
              {keyword}
            </span>
          ))}
        </div>
      </div>

      {/* --- 履歷匹配結果 --- */}
      {firstResumeResult && (
        <div className="bg-white p-6 border border-gray-200 rounded-lg shadow-xl">
          <h2 className="text-2xl font-semibold mb-4">
            履歷匹配分析：**{firstResumeResult.fileName}**
          </h2>
          
          <div className="text-4xl font-extrabold text-indigo-600">
            總匹配分數: **{firstResumeResult.analysisResult.matchScore.toFixed(2)}%**
          </div>

          <p className="mt-4 text-gray-700">
            *此分數基於履歷技能與 JD 關鍵字的重疊度計算。
          </p>

          {/* 如果你有更詳細的匹配數據，可以在此處展開 */}
          {/* <h3 className="text-lg font-medium mt-6">詳細技能比對...</h3> */}

        </div>
      )}
      
      {/* 返回按鈕 */}
      <div className="mt-8">
         <button 
            onClick={() => window.location.href = '/'} 
            className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-2 px-4 rounded"
         >
            返回上傳頁面
         </button>
      </div>

    </div>
  );
}