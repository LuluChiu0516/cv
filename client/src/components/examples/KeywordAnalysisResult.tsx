import KeywordAnalysisResult from '../KeywordAnalysisResult';
import type { ResumeAnalysisResult } from '@shared/schema';

export default function KeywordAnalysisResultExample() {
  // todo: remove mock functionality
  const mockAnalysisResult: ResumeAnalysisResult = {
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
    matchScore: 65,
    suggestions: [
      'Collaborated with cross-functional teams including designers, product managers, and QA engineers to deliver scalable web applications using React and TypeScript.',
      'Implemented CI/CD pipelines using Jenkins and Docker, reducing deployment time by 40% and improving code reliability.',
      'Mentored 3 junior developers on React best practices, code review processes, and agile development methodologies.',
      'Architected and deployed cloud-native applications on AWS using services like EC2, S3, and RDS, serving 10,000+ daily active users.',
      'Led agile development practices including sprint planning, daily standups, and retrospectives to improve team productivity by 25%.',
      'Designed and implemented PostgreSQL database schemas and optimized queries, improving application performance by 30%.',
      'Utilized Docker and Kubernetes for containerization and orchestration, enabling seamless scaling and deployment across environments.'
    ]
  };

  const handleExportResults = () => {
    console.log('Exporting analysis results...');
  };

  const handleCopyBulletPoints = (suggestions: string[]) => {
    const text = suggestions.map((s, i) => `${i + 1}. ${s}`).join('\n\n');
    navigator.clipboard.writeText(text).then(() => {
      console.log('Bullet points copied to clipboard');
    });
  };

  return (
    <KeywordAnalysisResult
      analysisResult={mockAnalysisResult}
      onExportResults={handleExportResults}
      onCopyBulletPoints={handleCopyBulletPoints}
    />
  );
}