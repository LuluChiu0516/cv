import { useState } from 'react';
import Header from './Header';
import FileUploadZone from './FileUploadZone';
import JobDescriptionInput from './JobDescriptionInput';
import KeywordAnalysisResult from './KeywordAnalysisResult';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Zap, CheckCircle, Upload } from 'lucide-react';
import type { ResumeAnalysisResult } from '@shared/schema';
import { UploadedFile, AnalysisResult } from '../types';
import { useNavigate } from 'react-router-dom'; 

// interface UploadedFile {
//   id: string;
//   name: string;
//   size: number;
//   type: string;
//   status: 'uploading' | 'complete' | 'error';
//   progress: number; 
//   // ⚡️ 關鍵修正：新增欄位來儲存 AI 分析的結果
//   // 假設後端返回的分析結果有一個 AnalysisResult 類型（你需要從後端定義中複製或參考）
//   analysis?: AnalysisResult; 
// }

export default function Dashboard() {
  const navigate = useNavigate(); // 初始化 navigate 函式
  const [activeSection, setActiveSection] = useState<'upload' | 'analyze' | 'results'>('upload');
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [jobDescription, setJobDescription] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  //const [analysisResult, setAnalysisResult] = useState<ResumeAnalysisResult | null>(null);
  const [finalMatchResult, setFinalMatchResult] = useState<ResumeAnalysisResult | null>(null); 
  const [showResults, setShowResults] = useState(false);
  const [jobAnalysisResult, setJobAnalysisResult] = useState<any | null>(null);
  //const [jobAnalysisResult, setJobAnalysisResult] = useState<JobAnalysisResult | null>(null);
    // 儲存 Resume 檔案 (假設你的上傳元件會設定這個 State)
    // ⚠️ 這裡你需要根據你的 Resume 檔案上傳方式來調整
    const [resumeFile, setResumeFile] = useState<File | null>(null); 
     

  //const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const handleFileUpload = async (files: File[]) => { // 必須是 async 函式
    if (files.length === 0) return;
   // 1. 🚨 關鍵修正：在這裡宣告並初始化 initialFiles 陣列
    const initialFiles: UploadedFile[] = []; 
    // 1. 初始化用於 UI 追蹤的狀態
    files.forEach((file, index) => {
      const newFile: UploadedFile = {
          // 💡 確保這裡有一個可以追蹤的 ID 或名稱
           id: Date.now().toString() + index, 
            name: file.name,
            size: file.size, 
            type: file.type, 
            status: 'uploading',
            progress: 0
      };
      initialFiles.push(newFile);

    });

    // ⚡️ 核心修正：將臨時檔案添加到 React 狀態中，讓網頁立即顯示檔名！
    setUploadedFiles(prev => [...prev, ...initialFiles]); 

    // 2. 構造 FormData
    const formData = new FormData();

    // 🚨 關鍵修正：將檔案添加到 FormData 中，並使用正確的鍵名 'files'
     // 1. 初始化用於 UI 追蹤的狀態
    // files.forEach((file, index) => {
    //       const newFile: UploadedFile = {
    //         id: Date.now().toString() + index, 
    //         name: file.name,
    //         size: file.size, // ⚡️ 修正 1: 補上 size
    //         type: file.type, // ⚡️ 修正 2: 補上 type
    //         // --- 必需屬性 (初始化狀態) ---
    //         status: 'uploading', // ⚡️ 修正 3: 補上 status
    //         progress: 0 // ⚡️ 修正 4: 補上 progress
    //             // ...
    //       }
    //       formData.append('resume', file);
    // }
  //);
    files.forEach(file => {
        // ⚡️ 核心修正：使用後端 Multer 預期的鍵名 'resume'
        formData.append('files', file);  
    });

    
    // 3. 🚨 關鍵修正：發送 API 請求到你的後端
    try { 
        const response = await fetch('http://127.0.0.1:5000/api/resume/upload', { ///api/resume/upload
            method: 'POST',
            body: formData,
            // 💡 不需要手動設置 Content-Type，FormData 會自動處理
        });

        if (!response.ok) {
            throw new Error(`Upload failed with status: ${response.status}`);
        }

        const result = await response.json();
        console.log("Backend Analysis Result:", result);

        const uploadedResult = result.results[0]; // 假設只處理第一個檔案

        // 🚨 關鍵修正 1：移除模擬計時器，讓 UI 依賴真實結果

        // 🚨 關鍵修正 2：更新你的檔案列表狀態 (setUploadedFiles)


        setUploadedFiles(prev => prev.map(f => {
            // 找到這個剛上傳的檔案 (可能通過檔名或一個臨時 ID)
            if (f.name === files[0].name && f.status === 'uploading') { 
                return { 
                    ...f, 
                    // 將狀態設為完成
                    status: 'complete', 
                    progress: 100,
                    
                    // ⚡️ 核心修正：將後端返回的 ID 和其他數據合併
                    id: String(uploadedResult.id), // <-- 確保是字串，以防萬一
                    analysis: uploadedResult.analysis || {}, // 確保 analysis 存在
                    // 你的網頁顯示檔名可能依賴 'name' 屬性
                    name: uploadedResult.name || f.name // 確保名稱依然存在
                };
            }
            return f;
        }));

        // // 4. 根據真實結果更新 UI 狀態 (取代你的 setTimeout 模擬)
        // setUploadedFiles(prev => prev.map(f => 
        //     f.id === files[0].id // 假設你只處理一個檔案或使用第一個 ID
        //       ? { ...f, status: 'complete', progress: 100 }
        //       : f
        // ));

        // // 💡 提示: 在這裡呼叫你的數據刷新/儀表板更新邏輯 (如果你有的話)

    } catch (error) {
        console.error("File upload and analysis error:", error);
        // 處理錯誤狀態
        setUploadedFiles(prev => prev.map(f => 
            f.id === files[0].id 
              ? { ...f, status: 'failed' }
              : f
        ));
    }
  };

  // const handleFileUpload = (files: File[]) => {
  //   files.forEach((file, index) => {
  //     const newFile: UploadedFile = {
  //       id: Date.now().toString() + index,
  //       name: file.name,
  //       size: file.size,
  //       type: file.type,
  //       status: 'uploading',
  //       progress: 0
  //     };
  //     setUploadedFiles(prev => [...prev, newFile]);
      
  //     // Simulate upload progress
  //     const interval = setInterval(() => {
  //       setUploadedFiles(prev => prev.map(f => 
  //         f.id === newFile.id 
  //           ? { ...f, progress: Math.min(f.progress + 20, 100) }
  //           : f
  //       ));
  //     }, 200);
      
  //     // Complete upload after progress reaches 100%
  //     setTimeout(() => {
  //       clearInterval(interval);
  //       setUploadedFiles(prev => prev.map(f => 
  //         f.id === newFile.id 
  //           ? { ...f, status: 'complete', progress: 100 }
  //           : f
  //       ));
  //     }, 1000);
  //   });
  //   console.log('Files uploaded to dashboard:', files);
  // };

  const handleRemoveFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
    console.log('File removed from dashboard:', id);
  };

//const [jobDescription, setJobDescription] = useState('');
//const [isAnalyzing, setIsAnalyzing] = useState(false);

const handleAnalyze = async () => { // 🚨 必須是 async 函式
      console.log("--- 進入 handleAnalyze 函式 ---"); 
    // 1. 檢查職位描述是否為空
    if (!jobDescription || jobDescription.trim().length < 20) { // 使用你自己的字數檢查
        console.error("Job description is too short or empty.");
        return;
    }
          
    // ⚡️ 核心修正：(A) 定義並計算有效的檔案 ID 列表
    //const validResumeIds = uploadedFiles
    const fileIdsToSend = uploadedFiles
        .filter(f => f.id && f.status === 'complete')
        .map(f => f.id);
    // 🚨 新增此行 Log 檢查！
    console.log("IDs being sent to /api/analyze/job:", fileIdsToSend);
    // 2. 關鍵檢查：(B) 如果列表為空，立即停止分析 (避免 400 錯誤)
    if (fileIdsToSend.length === 0) {
        console.error('Analysis blocked: No processed resume files found with IDs.');
        setIsAnalyzing(false); 
        return; 
    }
    setIsAnalyzing(true);
    try {
        // 2. 構造請求體
        const payload = { 
            // //jobText: jobDescription // 🚨 確保鍵名與後端預期的 body 結構匹配
            // jobDescription: jobDescription, // ❌ 將 jobText 改為 jobDescription
            // jobTitle: "", // 可選，但最好包含
            // resumeFileIds: validResumeIds
            // ⚡️ 修正 1: 將 jobDescription 改為後端常見的 jobText
            jobText: jobDescription, 
            jobTitle: "", // 保持可選

            // ⚡️ 修正 2: 將 resumeFileIds 改為後端常見的 resumeIds
            resumeIds: fileIdsToSend
        };
        // 3. 發送 API 請求
        const response = await fetch('http://127.0.0.1:5000/api/analyze/job', { 
        //const response = await fetch('/api/analyze/job', { // 💡 假設後端路由是 /api/analyze/job
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            //body: JSON.stringify(payload),
            body: JSON.stringify({
                // 🚨 修正關鍵！欄位名稱必須與後端 Zod Schema 匹配
                jobDescription: jobDescription, 
                resumeFileIds: fileIdsToSend,
            }),
        });

        if (!response.ok) {
    
            // 🚨 這裡會觸發 400 錯誤，建議也 log 出 response body 以除錯
            const errorBody = await response.json().catch(() => ({ message: 'No error body available' }));
            console.error("Analysis response error body:", errorBody);
            throw new Error(`Job analysis failed with status: ${response.status}`);
        }

        const result = await response.json();
        //const backendResult = await response.json(); 
        console.log("Job Analysis Backend Result:", result);
        // ✅ 使用 setter 函式來儲存結果
        // setJobAnalysisResult(result); 
        // setFinalMatchResult(result); // ⚡️ 核心修正：用於最終結果頁面
        // setShowResults(true); 
        // setActiveSection('results'); 
        // 4. ⚡️ 核心修正：使用後端返回的真實數據更新儀表板狀態
        // 這裡你需要將結果儲存到你用於顯示職位分析結果的狀態中
        // setJobAnalysisResult(result); 
                // 將 API 返回的完整結果 (result) 作為 state 傳遞給目標路由
        navigate('/analysis-results', { 
            state: { 
                analysisData: result 
            } 
        }); 

    } catch (error) {
        console.error("Job analysis error:", error);
    } finally {
        // 5. 無論成功或失敗，都解除鎖定
        setIsAnalyzing(false);
        console.log('Analysis completed');
    }

};

  // const handleAnalyze = () => {
  //   if (!jobDescription.trim() || uploadedFiles.length === 0) {
  //     console.log('Cannot analyze: missing job description or files');
  //     return;
  //   }

  //   setIsAnalyzing(true);
  //   console.log('Starting analysis...');
    
  //   // todo: remove mock functionality - simulate analysis
  //   setTimeout(() => {
  //     const mockResult: ResumeAnalysisResult = {
  //       jobKeywords: [
  //         'React', 'TypeScript', 'Node.js', 'JavaScript', 'AWS', 'Cloud platforms',
  //         'Agile development', 'Web applications', 'Database design', 'RESTful APIs',
  //         'CI/CD', 'Mentoring', 'Cross-functional teams', 'Senior Software Engineer',
  //         'Docker', 'Kubernetes', 'MongoDB', 'PostgreSQL', 'Git', 'Jest', 'Testing'
  //       ],
  //       resumeKeywords: [
  //         'React', 'TypeScript', 'JavaScript', 'Web applications', 'Database design',
  //         'RESTful APIs', 'Git', 'Jest', 'Testing', 'MongoDB', 'Node.js'
  //       ],
  //       missingKeywords: [
  //         'AWS', 'Cloud platforms', 'Agile development', 'CI/CD', 'Mentoring',
  //         'Cross-functional teams', 'Senior Software Engineer', 'Docker', 'Kubernetes', 'PostgreSQL'
  //       ],
  //       matchingKeywords: [
  //         'React', 'TypeScript', 'JavaScript', 'Web applications', 'Database design',
  //         'RESTful APIs', 'Git', 'Jest', 'Testing', 'MongoDB', 'Node.js'
  //       ],
  //       matchScore: Math.floor(Math.random() * 40) + 50, // 50-90% range
  //       suggestions: [
  //         'Collaborated with cross-functional teams including designers, product managers, and QA engineers to deliver scalable web applications using React and TypeScript.',
  //         'Implemented CI/CD pipelines using Jenkins and Docker, reducing deployment time by 40% and improving code reliability.',
  //         'Mentored 3 junior developers on React best practices, code review processes, and agile development methodologies.',
  //         'Architected and deployed cloud-native applications on AWS using services like EC2, S3, and RDS, serving 10,000+ daily active users.',
  //         'Led agile development practices including sprint planning, daily standups, and retrospectives to improve team productivity by 25%.'
  //       ]
  //     };
      
  //     setAnalysisResult(mockResult);
  //     setIsAnalyzing(false);
  //     setShowResults(true);
  //     setActiveSection('results');
  //     console.log('Analysis completed');
  //   }, 3000);
  // };

  const handleClearJobDescription = () => {
    setJobDescription('');
    console.log('Job description cleared from dashboard');
  };

  const canProceedToAnalysis = uploadedFiles.length > 0 && uploadedFiles.some(f => f.status === 'complete');
  const canAnalyze = canProceedToAnalysis && jobDescription.trim().split(/\s+/).length >= 20;

  return (
    <div className="min-h-screen bg-background">
      <Header activeSection={activeSection} onSectionChange={setActiveSection} />
      
      <main className="container mx-auto px-4 py-8">
        {!showResults ? (
          <div className="max-w-7xl mx-auto">
            {/* Hero Section */}
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-hero-title">
                Optimize Your Resume with AI
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
                Upload your resume, paste a job description, and get AI-powered insights on missing keywords and tailored suggestions to pass ATS systems.
              </p>
              
              {/* Progress Indicator */}
              <div className="flex items-center justify-center space-x-4 mb-8">
                <div className={`flex items-center space-x-2 ${uploadedFiles.some(f => f.status === 'complete') ? 'text-green-600' : 'text-muted-foreground'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    uploadedFiles.some(f => f.status === 'complete') 
                      ? 'bg-green-100 text-green-600 dark:bg-green-900/20' 
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    {uploadedFiles.some(f => f.status === 'complete') ? (
                      <CheckCircle className="h-4 w-4" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                  </div>
                  <span className="text-sm font-medium">Upload Files</span>
                </div>
                
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                
                <div className={`flex items-center space-x-2 ${canAnalyze ? 'text-green-600' : 'text-muted-foreground'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    canAnalyze 
                      ? 'bg-green-100 text-green-600 dark:bg-green-900/20' 
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    <Zap className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-medium">Analyze</span>
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-8">
              {/* File Upload Section */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold">1. Upload Your Resume</h3>
                  {uploadedFiles.some(f => f.status === 'complete') && (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  )}
                </div>
                <FileUploadZone
                  onFileUpload={handleFileUpload}
                  uploadedFiles={uploadedFiles}
                  onRemoveFile={handleRemoveFile}
                />
              </div>

              {/* Job Description Section */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold">2. Add Job Description</h3>
                  {canAnalyze && (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  )}
                </div>
                <JobDescriptionInput
                  value={jobDescription}
                  onChange={setJobDescription}
                  onAnalyze={handleAnalyze}
                  onClear={handleClearJobDescription}
                  isAnalyzing={isAnalyzing}
                  extractedKeywords={jobAnalysisResult?.extractedKeywords || []}
                  //extractedKeywords={jobDescription ? ['React', 'TypeScript', 'Node.js', 'AWS', 'Agile'] : []} // ❌ 移除硬編碼
                />
              </div>
            </div>

            {/* Analysis Button */}
            {canProceedToAnalysis && (
              <div className="mt-12 text-center">
                <Card className="max-w-md mx-auto">
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <div className="text-center">
                        <Zap className="h-8 w-8 text-primary mx-auto mb-2" />
                        <h4 className="font-semibold mb-2">Ready to Analyze!</h4>
                        <p className="text-sm text-muted-foreground mb-4">
                          We'll compare your resume against the job requirements and provide optimization suggestions.
                        </p>
                      </div>
                      <Button
                        onClick={handleAnalyze}
                        disabled={!canAnalyze || isAnalyzing}
                        size="lg"
                        className="w-full"
                        data-testid="button-start-analysis"
                      >
                        {isAnalyzing ? (
                          <>
                            <Zap className="mr-2 h-4 w-4 animate-spin" />
                            Analyzing with AI...
                          </>
                        ) : (
                          <>
                            <Zap className="mr-2 h-4 w-4" />
                            Start AI Analysis
                          </>
                        )}
                      </Button>
                      {!canAnalyze && jobDescription.trim().split(/\s+/).length < 20 && (
                        <p className="text-xs text-amber-600">
                          Please provide a more detailed job description for accurate analysis.
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        ) : (
          /* Results Section */
          <div className="max-w-4xl mx-auto">
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-bold mb-2">Analysis Complete!</h2>
              <p className="text-muted-foreground">
                Here's how your resume matches the job requirements
              </p>
            </div>
            
            {finalMatchResult && (
              <KeywordAnalysisResult
                analysisResult={finalMatchResult}
                onExportResults={() => console.log('Export results')}
                onCopyBulletPoints={(suggestions) => {
                  const text = suggestions.map((s, i) => `${i + 1}. ${s}`).join('\n\n');
                  navigator.clipboard.writeText(text).then(() => {
                    console.log('Bullet points copied to clipboard');
                  });
                }}
              />
            )}

            <div className="mt-8 text-center">
              <Button
                variant="outline"
                onClick={() => {
                  setShowResults(false);
                  setActiveSection('upload');
                  setAnalysisResult(result);//backendResult
                  console.log('Starting new analysis');
                }}
                data-testid="button-new-analysis"
              >
                Start New Analysis
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}