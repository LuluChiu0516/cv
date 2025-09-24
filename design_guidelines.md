# Design Guidelines: AI-Powered Job Seeking Platform

## Design Approach
**Selected Approach:** Reference-Based (Productivity Tools)
**Primary References:** Linear, Notion, Asana
**Justification:** This is a utility-focused tool where efficiency and workflow optimization are paramount. Users need clear, distraction-free interfaces to upload documents, analyze text, and review results.

## Core Design Elements

### A. Color Palette
**Light Mode:**
- Primary: 234 89% 20% (deep professional blue)
- Secondary: 234 25% 45% (muted blue-gray)
- Background: 0 0% 98% (off-white)
- Surface: 0 0% 100% (pure white)
- Success: 142 76% 36% (professional green)
- Warning: 38 92% 50% (amber for attention)

**Dark Mode:**
- Primary: 234 89% 70% (lighter blue for contrast)
- Secondary: 234 15% 65% (lighter blue-gray)
- Background: 222 84% 5% (dark navy)
- Surface: 215 28% 17% (elevated dark blue)
- Success: 142 52% 52% (muted green)
- Warning: 38 75% 60% (softer amber)

### B. Typography
**Primary Font:** Inter (Google Fonts)
**Secondary Font:** JetBrains Mono (for code/technical content)

**Hierarchy:**
- H1: 2.25rem (36px), font-bold
- H2: 1.875rem (30px), font-semibold
- H3: 1.5rem (24px), font-medium
- Body: 1rem (16px), font-normal
- Small: 0.875rem (14px), font-normal

### C. Layout System
**Spacing Primitives:** Tailwind units of 2, 4, 6, 8, 12, 16
- Micro spacing: p-2, m-2 (8px)
- Standard spacing: p-4, m-4 (16px)
- Section spacing: p-8, m-8 (32px)
- Large spacing: p-16, m-16 (64px)

**Grid:** 12-column responsive grid with 4/6/8 column content areas

### D. Component Library

**Navigation:**
- Clean horizontal nav with minimal items
- Subtle hover states with 2px bottom border
- Mobile: Hamburger menu with slide-out panel

**Upload Interface:**
- Large drag-and-drop zone with dashed border
- File type icons and progress indicators
- Multiple file support with individual removal options

**Analysis Display:**
- Card-based layout for keyword comparison
- Color-coded keyword highlighting (missing: red, present: green)
- Expandable sections for detailed analysis

**Forms:**
- Large textarea for job description input
- Clean input styling with subtle focus states
- Upload areas integrated seamlessly

**Data Visualization:**
- Simple progress bars for keyword match percentages
- Clean tables for keyword lists
- Minimal charts if needed (avoid over-decoration)

### E. Key Interactions
- Smooth transitions (200-300ms)
- Subtle hover states on interactive elements
- Loading states for AI processing
- Success/error notifications (toast style)

## Layout Structure

**Header:** Logo + navigation (Upload, Analyze, Results)
**Main Content Area:** 
- File upload section (prominent)
- Job description input
- Analysis results panel
**Footer:** Minimal with essential links

## Visual Hierarchy
1. **Primary Actions:** File upload and analysis buttons (prominent, colored)
2. **Content Areas:** Clear card boundaries with subtle shadows
3. **Results:** Color-coded keyword matches with clear visual separation
4. **Secondary Info:** Muted text for helper content

## Professional Aesthetic
- Clean, minimal interface avoiding unnecessary decoration
- Focus on content and functionality
- Consistent spacing and alignment
- Professional color choices suitable for career-focused users
- Trust-building through clean, organized presentation

This design prioritizes clarity, efficiency, and professional credibility while maintaining modern visual standards appropriate for a productivity-focused job-seeking tool.