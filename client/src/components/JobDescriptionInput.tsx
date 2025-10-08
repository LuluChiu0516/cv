import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Briefcase, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface JobDescriptionInputProps {
  value: string;
  onChange: (value: string) => void;
  onAnalyze: () => void;
  onClear: () => void;
  isAnalyzing?: boolean;
  wordCount?: number;
  extractedKeywords?: string[];
}

export default function JobDescriptionInput({ 
  value, 
  onChange, 
  onAnalyze, 
  onClear,
  isAnalyzing = false,
  wordCount = 0,
  extractedKeywords = []
}: JobDescriptionInputProps) {
  const [showKeywords, setShowKeywords] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
  };

  const getWordCount = (text: string) => {
    return text.trim() ? text.trim().split(/\s+/).length : 0;
  };

  const currentWordCount = getWordCount(value);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div className="flex items-center space-x-2">
          <Briefcase className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">Job Description</CardTitle>
        </div>
        {value && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              onClear();
              console.log('Job description cleared');
            }}
            data-testid="button-clear-job-description"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Textarea
            placeholder="Paste the job description here... Include the full job posting with requirements, qualifications, and responsibilities."
            value={value}
            onChange={handleInputChange}
            className="min-h-[300px] resize-y"
            data-testid="textarea-job-description"
          />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span data-testid="text-word-count">
              {currentWordCount} words
            </span>
            {currentWordCount > 0 && (
              <span className={currentWordCount < 50 ? 'text-amber-600' : 'text-green-600'}>
                {currentWordCount < 50 ? 'Add more details for better analysis' : 'Good length for analysis'}
              </span>
            )}
          </div>
        </div>

        {extractedKeywords.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-sm">Detected Keywords</h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowKeywords(!showKeywords);
                  console.log('Toggle keywords visibility:', !showKeywords);
                }}
                data-testid="button-toggle-keywords"
              >
                {showKeywords ? 'Hide' : `Show ${extractedKeywords.length}`}
              </Button>
            </div>
            {showKeywords && (
              <div className="flex flex-wrap gap-2" data-testid="keywords-container">
                {extractedKeywords.slice(0, 20).map((keyword, index) => (
                  <Badge 
                    key={index} 
                    variant="secondary" 
                    className="text-xs"
                    data-testid={`keyword-${index}`}
                  >
                    {keyword}
                  </Badge>
                ))}
                {extractedKeywords.length > 20 && (
                  <Badge variant="outline" className="text-xs">
                    +{extractedKeywords.length - 20} more
                  </Badge>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <Button
            onClick={() => {
              onAnalyze();
              console.log('Analysis started');
            }}
            //disabled={!value.trim() || currentWordCount < 20 || isAnalyzing}
            // ⚡️ 核心修正：將 disabled 屬性強制設置為 false 進行測試
            disabled={false} 
            className="flex-1"
            data-testid="button-analyze-job"
          >
            {isAnalyzing ? (
              <>
                <Sparkles className="mr-2 h-4 w-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Analyze Job Requirements
              </>
            )}
          </Button>
        </div>

        {currentWordCount < 20 && value.trim() && (
          <p className="text-sm text-amber-600 bg-amber-50 dark:bg-amber-950/20 p-3 rounded-lg">
            Please provide a more detailed job description (at least 20 words) for accurate keyword analysis.
          </p>
        )}
      </CardContent>
    </Card>
  );
}