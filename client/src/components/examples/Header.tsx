import Header from '../Header';
import { useState } from 'react';

export default function HeaderExample() {
  const [activeSection, setActiveSection] = useState<'upload' | 'analyze' | 'results'>('upload');

  return (
    <Header
      activeSection={activeSection}
      onSectionChange={setActiveSection}
    />
  );
}