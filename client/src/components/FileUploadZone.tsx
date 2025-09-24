import { useDropzone } from 'react-dropzone';
import { Upload, FileText, X, Check } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useState } from 'react';

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  status: 'uploading' | 'complete' | 'error';
  progress: number;
}

interface FileUploadZoneProps {
  onFileUpload: (files: File[]) => void;
  uploadedFiles: UploadedFile[];
  onRemoveFile: (id: string) => void;
  maxFiles?: number;
}

export default function FileUploadZone({ 
  onFileUpload, 
  uploadedFiles, 
  onRemoveFile, 
  maxFiles = 5 
}: FileUploadZoneProps) {
  const [dragActive, setDragActive] = useState(false);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/msword': ['.doc'],
      'text/plain': ['.txt']
    },
    maxFiles,
    onDrop: (acceptedFiles) => {
      onFileUpload(acceptedFiles);
      console.log('Files uploaded:', acceptedFiles);
    },
    onDragEnter: () => setDragActive(true),
    onDragLeave: () => setDragActive(false),
  });

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4">
      <Card className="border-dashed border-2 transition-colors duration-200 hover-elevate" 
            style={{ 
              borderColor: isDragActive || dragActive ? 'hsl(var(--primary))' : undefined 
            }}>
        <CardContent className="p-8">
          <div 
            {...getRootProps()} 
            className="text-center cursor-pointer"
            data-testid="file-upload-zone"
          >
            <input {...getInputProps()} data-testid="file-input" />
            <div className="flex flex-col items-center space-y-4">
              <div className={`p-4 rounded-full transition-colors duration-200 ${
                isDragActive || dragActive 
                  ? 'bg-primary/10 text-primary' 
                  : 'bg-muted text-muted-foreground'
              }`}>
                <Upload className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">
                  {isDragActive ? 'Drop your files here' : 'Upload your resume files'}
                </h3>
                <p className="text-muted-foreground mb-4">
                  Drag and drop your resume files, or click to browse
                </p>
                <p className="text-sm text-muted-foreground">
                  Supports PDF, Word (.docx, .doc), and TXT files • Max {maxFiles} files
                </p>
              </div>
              <Button variant="outline" size="lg" data-testid="button-browse-files">
                Browse Files
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {uploadedFiles.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <h4 className="font-semibold mb-4" data-testid="text-uploaded-files">
              Uploaded Files ({uploadedFiles.length})
            </h4>
            <div className="space-y-3">
              {uploadedFiles.map((file) => (
                <div 
                  key={file.id} 
                  className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  data-testid={`file-item-${file.id}`}
                >
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <div className="flex-shrink-0">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate" data-testid={`text-filename-${file.id}`}>
                        {file.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    {file.status === 'uploading' && (
                      <div className="w-20">
                        <Progress value={file.progress} className="h-2" />
                      </div>
                    )}
                    {file.status === 'complete' && (
                      <div className="text-green-600">
                        <Check className="h-5 w-5" />
                      </div>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        onRemoveFile(file.id);
                        console.log('File removed:', file.id);
                      }}
                      data-testid={`button-remove-${file.id}`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}