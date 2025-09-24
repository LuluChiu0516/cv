import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Lightbulb, Target, CheckCircle, XCircle, AlertTriangle, Download, Copy } from 'lucide-react';
import { useState } from 'react';
import type { ResumeAnalysisResult } from '@shared/schema';

interface KeywordAnalysisResultProps {
  analysisResult: ResumeAnalysisResult;
  onExportResults?: () => void;
  onCopyBulletPoints?: (suggestions: string[]) => void;
}

export default function KeywordAnalysisResult({ 
  analysisResult, 
  onExportResults,
  onCopyBulletPoints 
}: KeywordAnalysisResultProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'missing' | 'suggestions'>('overview');

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-amber-600';
    return 'text-red-600';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent Match';
    if (score >= 60) return 'Good Match';
    if (score >= 40) return 'Fair Match';
    return 'Poor Match';
  };

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div className="flex items-center space-x-2">
          <Target className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">Analysis Results</CardTitle>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (onCopyBulletPoints) onCopyBulletPoints(analysisResult.suggestions);
              console.log('Bullet points copied');
            }}
            data-testid="button-copy-suggestions"
          >
            <Copy className="mr-2 h-4 w-4" />
            Copy
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (onExportResults) onExportResults();
              console.log('Results exported');
            }}
            data-testid="button-export-results"
          >
            <Download className="mr-2 h-4 w-4" />
            Export
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Match Score */}
        <div className="text-center space-y-3">
          <div className="space-y-1">
            <h3 className={`text-3xl font-bold ${getScoreColor(analysisResult.matchScore)}`} data-testid="text-match-score">
              {analysisResult.matchScore}%
            </h3>
            <p className="text-muted-foreground" data-testid="text-match-label">
              {getScoreLabel(analysisResult.matchScore)}
            </p>
          </div>
          <Progress 
            value={analysisResult.matchScore} 
            className="w-full max-w-md mx-auto"
            data-testid="progress-match-score"
          />
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="space-y-1">
            <p className="text-2xl font-semibold text-green-600" data-testid="text-matching-count">
              {analysisResult.matchingKeywords.length}
            </p>
            <p className="text-sm text-muted-foreground">Matching</p>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-semibold text-red-600" data-testid="text-missing-count">
              {analysisResult.missingKeywords.length}
            </p>
            <p className="text-sm text-muted-foreground">Missing</p>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-semibold text-blue-600" data-testid="text-total-keywords">
              {analysisResult.jobKeywords.length}
            </p>
            <p className="text-sm text-muted-foreground">Total</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b">
          <div className="flex space-x-8">
            {[
              { id: 'overview', label: 'Overview', icon: CheckCircle },
              { id: 'missing', label: 'Missing Keywords', icon: AlertTriangle },
              { id: 'suggestions', label: 'Suggestions', icon: Lightbulb }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  setActiveTab(id as any);
                  console.log('Tab changed:', id);
                }}
                className={`flex items-center space-x-2 py-2 px-1 border-b-2 text-sm font-medium transition-colors ${
                  activeTab === id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
                data-testid={`tab-${id}`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="space-y-4">
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-3 text-green-600 flex items-center">
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Keywords Found in Resume ({analysisResult.matchingKeywords.length})
                </h4>
                <div className="flex flex-wrap gap-2" data-testid="matching-keywords-container">
                  {analysisResult.matchingKeywords.map((keyword, index) => (
                    <Badge key={index} variant="default" className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">
                      {keyword}
                    </Badge>
                  ))}
                </div>
              </div>
              
              {analysisResult.missingKeywords.length > 0 && (
                <div>
                  <h4 className="font-medium mb-3 text-red-600 flex items-center">
                    <XCircle className="mr-2 h-4 w-4" />
                    Missing from Resume ({analysisResult.missingKeywords.slice(0, 8).length})
                  </h4>
                  <div className="flex flex-wrap gap-2" data-testid="missing-keywords-preview">
                    {analysisResult.missingKeywords.slice(0, 8).map((keyword, index) => (
                      <Badge key={index} variant="destructive" className="bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400">
                        {keyword}
                      </Badge>
                    ))}
                    {analysisResult.missingKeywords.length > 8 && (
                      <Badge variant="outline" className="text-muted-foreground">
                        +{analysisResult.missingKeywords.length - 8} more
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'missing' && (
            <div className="space-y-3">
              <p className="text-muted-foreground text-sm">
                These keywords from the job description were not found in your resume:
              </p>
              <div className="flex flex-wrap gap-2" data-testid="all-missing-keywords">
                {analysisResult.missingKeywords.map((keyword, index) => (
                  <Badge key={index} variant="destructive" className="bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400">
                    {keyword}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'suggestions' && (
            <div className="space-y-4">
              <p className="text-muted-foreground text-sm">
                Here are AI-generated bullet points to help you integrate missing keywords:
              </p>
              <div className="space-y-3" data-testid="suggestions-list">
                {analysisResult.suggestions.map((suggestion, index) => (
                  <div key={index} className="p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm leading-relaxed" data-testid={`suggestion-${index}`}>
                      • {suggestion}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}