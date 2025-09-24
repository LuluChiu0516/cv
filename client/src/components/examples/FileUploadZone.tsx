import FileUploadZone from '../FileUploadZone';
import { useState } from 'react';

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  status: 'uploading' | 'complete' | 'error';
  progress: number;
}

export default function FileUploadZoneExample() {
  // todo: remove mock functionality
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([
    {
      id: '1',
      name: 'John_Doe_Resume.pdf',
      size: 245760,
      type: 'application/pdf',
      status: 'complete',
      progress: 100
    },
    {
      id: '2', 
      name: 'Cover_Letter.docx',
      size: 56320,
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      status: 'uploading',
      progress: 65
    }
  ]);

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
  };

  const handleRemoveFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
  };

  return (
    <FileUploadZone
      onFileUpload={handleFileUpload}
      uploadedFiles={uploadedFiles}
      onRemoveFile={handleRemoveFile}
    />
  );
}