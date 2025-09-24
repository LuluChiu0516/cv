import { useState } from 'react';
import Header from './Header';
import FileUploadZone from './FileUploadZone';
import JobDescriptionInput from './JobDescriptionInput';
import KeywordAnalysisResult from './KeywordAnalysisResult';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, Zap, CheckCircle, Upload } from 'lucide-react';
import type { ResumeAnalysisResult } from '@shared/schema';

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  status: 'uploading' | 'complete' | 'error';
  progress: number;
}

export default function Dashboard() {
  const [activeSection, setActiveSection] = useState<'upload' | 'analyze' | 'results'>('upload');
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [jobDescription, setJobDescription] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ResumeAnalysisResult | null>(null);
  const [showResults, setShowResults] = useState(false);

  const handleFileUpload = (files: File[]) => {
    files.forEach((file, index) => {
      const newFile: UploadedFile = {
        id: Date.now().toString() + index,
        name: file.name,
        size: file.size,
        type: file.type,
        status: 'uploading',
        progress: 0
      };
      setUploadedFiles(prev => [...prev, newFile]);
      
      // Simulate upload progress
      const interval = setInterval(() => {
        setUploadedFiles(prev => prev.map(f => 
          f.id === newFile.id 
            ? { ...f, progress: Math.min(f.progress + 20, 100) }
            : f
        ));
      }, 200);
      
      // Complete upload after progress reaches 100%
      setTimeout(() => {
        clearInterval(interval);
        setUploadedFiles(prev => prev.map(f => 
          f.id === newFile.id 
            ? { ...f, status: 'complete', progress: 100 }
            : f
        ));
      }, 1000);
    });
    console.log('Files uploaded to dashboard:', files);
  };

  const handleRemoveFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
    console.log('File removed from dashboard:', id);
  };

  const handleAnalyze = () => {
    if (!jobDescription.trim() || uploadedFiles.length === 0) {
      console.log('Cannot analyze: missing job description or files');
      return;
    }

    setIsAnalyzing(true);
    console.log('Starting analysis...');
    
    // todo: remove mock functionality - simulate analysis
    setTimeout(() => {
      const mockResult: ResumeAnalysisResult = {
        jobKeywords: [
          'React', 'TypeScript', 'Node.js', 'JavaScript', 'AWS', 'Cloud platforms',
          'Agile development', 'Web applications', 'Database design', 'RESTful APIs',
          'CI/CD', 'Mentoring', 'Cross-functional teams', 'Senior Software Engineer',
          'Docker', 'Kubernetes', 'MongoDB', 'PostgreSQL', 'Git', 'Jest', 'Testing'
        ],
        resumeKeywords: [
          'React', 'TypeScript', 'JavaScript', 'Web applications', 'Database design',
          'RESTful APIs', 'Git', 'Jest', 'Testing', 'MongoDB', 'Node.js'
        ],
        missingKeywords: [
          'AWS', 'Cloud platforms', 'Agile development', 'CI/CD', 'Mentoring',
          'Cross-functional teams', 'Senior Software Engineer', 'Docker', 'Kubernetes', 'PostgreSQL'
        ],
        matchingKeywords: [
          'React', 'TypeScript', 'JavaScript', 'Web applications', 'Database design',
          'RESTful APIs', 'Git', 'Jest', 'Testing', 'MongoDB', 'Node.js'
        ],
        matchScore: Math.floor(Math.random() * 40) + 50, // 50-90% range
        suggestions: [
          'Collaborated with cross-functional teams including designers, product managers, and QA engineers to deliver scalable web applications using React and TypeScript.',
          'Implemented CI/CD pipelines using Jenkins and Docker, reducing deployment time by 40% and improving code reliability.',
          'Mentored 3 junior developers on React best practices, code review processes, and agile development methodologies.',
          'Architected and deployed cloud-native applications on AWS using services like EC2, S3, and RDS, serving 10,000+ daily active users.',
          'Led agile development practices including sprint planning, daily standups, and retrospectives to improve team productivity by 25%.'
        ]
      };
      
      setAnalysisResult(mockResult);
      setIsAnalyzing(false);
      setShowResults(true);
      setActiveSection('results');
      console.log('Analysis completed');
    }, 3000);
  };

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
                  extractedKeywords={jobDescription ? ['React', 'TypeScript', 'Node.js', 'AWS', 'Agile'] : []}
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
            
            {analysisResult && (
              <KeywordAnalysisResult
                analysisResult={analysisResult}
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
                  setAnalysisResult(null);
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