import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Moon, Sun, Zap, FileText, BarChart3 } from 'lucide-react';
import { useState, useEffect } from 'react';

interface HeaderProps {
  activeSection?: 'upload' | 'analyze' | 'results';
  onSectionChange?: (section: 'upload' | 'analyze' | 'results') => void;
}

export default function Header({ activeSection = 'upload', onSectionChange }: HeaderProps) {
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    // Check for saved theme preference or default to light mode
    const saved = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = saved === 'dark' || (!saved && prefersDark);
    
    setDarkMode(isDark);
    document.documentElement.classList.toggle('dark', isDark);
  }, []);

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    document.documentElement.classList.toggle('dark', newMode);
    localStorage.setItem('theme', newMode ? 'dark' : 'light');
    console.log('Theme changed to:', newMode ? 'dark' : 'light');
  };

  const navItems = [
    { id: 'upload' as const, label: 'Upload', icon: FileText, description: 'Upload your resume files' },
    { id: 'analyze' as const, label: 'Analyze', icon: Zap, description: 'Compare with job descriptions' },
    { id: 'results' as const, label: 'Results', icon: BarChart3, description: 'View keyword analysis' }
  ];

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-primary rounded-lg">
                <Zap className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold" data-testid="text-app-title">ResumeAI</h1>
                <p className="text-xs text-muted-foreground">AI-Powered Job Matching</p>
              </div>
            </div>
            <Badge variant="secondary" className="ml-2 text-xs">
              Beta
            </Badge>
          </div>

          {/* Navigation */}
          <nav className="hidden md:flex items-center space-x-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              
              return (
                <Button
                  key={item.id}
                  variant={isActive ? "default" : "ghost"}
                  size="sm"
                  onClick={() => {
                    if (onSectionChange) onSectionChange(item.id);
                    console.log('Navigation clicked:', item.id);
                  }}
                  className="flex items-center space-x-2"
                  data-testid={`nav-${item.id}`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Button>
              );
            })}
          </nav>

          {/* Mobile Navigation */}
          <div className="md:hidden flex items-center space-x-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              
              return (
                <Button
                  key={item.id}
                  variant={isActive ? "default" : "ghost"}
                  size="icon"
                  onClick={() => {
                    if (onSectionChange) onSectionChange(item.id);
                    console.log('Mobile navigation clicked:', item.id);
                  }}
                  data-testid={`mobile-nav-${item.id}`}
                >
                  <Icon className="h-4 w-4" />
                </Button>
              );
            })}
          </div>

          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleDarkMode}
            data-testid="button-theme-toggle"
          >
            {darkMode ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}