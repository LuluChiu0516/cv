import JobDescriptionInput from '../JobDescriptionInput';
import { useState } from 'react';

export default function JobDescriptionInputExample() {
  // todo: remove mock functionality
  const [jobDescription, setJobDescription] = useState(
    'We are looking for a Senior Software Engineer to join our growing team. The ideal candidate will have 5+ years of experience with React, TypeScript, and Node.js. You should be proficient in modern JavaScript frameworks, have experience with cloud platforms like AWS, and understand agile development methodologies. Responsibilities include developing scalable web applications, mentoring junior developers, and collaborating with cross-functional teams. Experience with database design, RESTful APIs, and CI/CD pipelines is highly preferred.'
  );
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [extractedKeywords] = useState([
    'Senior Software Engineer', 'React', 'TypeScript', 'Node.js', 'JavaScript',
    'AWS', 'Cloud platforms', 'Agile development', 'Web applications', 
    'Database design', 'RESTful APIs', 'CI/CD', 'Mentoring', 'Cross-functional teams'
  ]);

  const handleAnalyze = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      setIsAnalyzing(false);
    }, 2000);
  };

  const handleClear = () => {
    setJobDescription('');
  };

  return (
    <JobDescriptionInput
      value={jobDescription}
      onChange={setJobDescription}
      onAnalyze={handleAnalyze}
      onClear={handleClear}
      isAnalyzing={isAnalyzing}
      extractedKeywords={extractedKeywords}
    />
  );
}