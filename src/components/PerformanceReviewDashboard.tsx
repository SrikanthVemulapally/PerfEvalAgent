import { useState, useMemo, useEffect } from 'react';
import { EngineerMetrics, Story, Defect } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

// Database API for AI summaries persistence

interface PerformanceReviewDashboardProps {
  engineerMetrics: EngineerMetrics[];
  stories: Story[];
  defects: Defect[];
}

interface EngineerReview {
  engineer: string;
  team: string;
  achievementScore: number;
  approachImpactScore: number;
  overallRating: number;
  storyPoints: number;
  storiesCompleted: number;
  defectsFixed: number;
  overallEffort: number;
  achievements: string[];
  approach: string[];
  impact: string[];
  aiSummary?: string;
  generatingSummary?: boolean;
}

export default function PerformanceReviewDashboard({ engineerMetrics, stories, defects }: PerformanceReviewDashboardProps) {
  const [selectedEngineer, setSelectedEngineer] = useState<EngineerReview | null>(null);
  const [filterTeam, setFilterTeam] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'engineer' | 'team' | 'storyPoints' | 'storiesCompleted' | 'defectsFixed' | 'overallEffort'>('overallEffort');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [generatingAll, setGeneratingAll] = useState(false);
  const [aiSummaries, setAiSummaries] = useState<Record<string, string>>({});
  const [aiWorkItemsSummaries, setAiWorkItemsSummaries] = useState<Record<string, string>>({});
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'overview' | 'review' | 'workitems'>('overview');
  const [workItemsSubTab, setWorkItemsSubTab] = useState<'summary' | 'features' | 'enhancements' | 'bugs'>('summary');

  // Load saved summaries from database on mount
  useEffect(() => {
    loadSummariesFromDatabase();
  }, []);

  // Load AI summaries from database
  const loadSummariesFromDatabase = async () => {
    try {
      const engineerNames = engineerMetrics.map(m => m.engineer);
      const response = await fetch('/api/ai-summaries/get', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ engineerNames })
      });

      if (response.ok) {
        const data = await response.json();
        const performanceReviews: Record<string, string> = {};
        const workItemsSummaries: Record<string, string> = {};

        Object.entries(data.summaries).forEach(([engineer, summaries]: [string, any]) => {
          if (summaries.performance_review) {
            performanceReviews[engineer] = summaries.performance_review;
          }
          if (summaries.work_items) {
            workItemsSummaries[engineer] = summaries.work_items;
          }
        });

        setAiSummaries(performanceReviews);
        setAiWorkItemsSummaries(workItemsSummaries);
      }
    } catch (error) {
      console.error('Failed to load AI summaries from database:', error);
    }
  };

  // Save AI summary to database
  const saveSummaryToDatabase = async (engineerName: string, summaryType: 'performance_review' | 'work_items', summaryContent: string) => {
    try {
      await fetch('/api/ai-summaries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          engineerName,
          summaryType,
          summaryContent
        })
      });
    } catch (error) {
      console.error('Failed to save AI summary to database:', error);
    }
  };

  // Expose copy function to window for onclick handlers
  useEffect(() => {
    (window as any).copySection = (sectionName: string) => {
      if (selectedEngineer && aiSummaries[selectedEngineer.engineer]) {
        // Pass the full content so copySection can extract the section properly
        copySection(sectionName, aiSummaries[selectedEngineer.engineer]);
      }
    };
    return () => {
      delete (window as any).copySection;
    };
  }, [selectedEngineer, aiSummaries]);

  // Calculate review scores based on metrics
  const engineerReviews = useMemo(() => {
    // Calculate team averages for comparison
    const avgStoryPoints = engineerMetrics.reduce((sum, m) => sum + m.storyPointsCompleted, 0) / engineerMetrics.length;
    const avgDefects = engineerMetrics.reduce((sum, m) => sum + m.defectsFixed, 0) / engineerMetrics.length;
    const avgContribution = engineerMetrics.reduce((sum, m) => sum + m.contributionScore, 0) / engineerMetrics.length;
    
    return engineerMetrics.map((metric): EngineerReview => {
      // Calculate overall effort: story points from stories + story points from defects
      const engineerStories = stories.filter(s => s.assignee === metric.engineer && ['Complete', 'Done', 'Completed', 'Closed'].includes(s.state));
      const engineerDefects = defects.filter(d => d.assignee === metric.engineer && ['Complete', 'Done', 'Completed', 'Closed', 'Resolved', 'Fixed'].includes(d.state));
      
      const storyPointsFromStories = engineerStories.reduce((sum, s) => sum + (s.storyPoints || 0), 0);
      const storyPointsFromDefects = engineerDefects.reduce((sum, d) => sum + (d.storyPoints || 0), 0);
      const overallEffort = storyPointsFromStories + storyPointsFromDefects;
      // Achievement Score (1-5) - More realistic distribution
      // Compare against team average, not just absolute numbers
      let achievementScore = 3; // Start at "Meets Expectations"
      
      const storyPointRatio = avgStoryPoints > 0 ? metric.storyPointsCompleted / avgStoryPoints : 0;
      const contributionRatio = avgContribution > 0 ? metric.contributionScore / avgContribution : 0;
      
      if (contributionRatio >= 1.3 && storyPointRatio >= 1.2) {
        achievementScore = 5; // Exceptional - significantly above average
      } else if (contributionRatio >= 1.15 && storyPointRatio >= 1.1) {
        achievementScore = 4; // Exceeds Expectations
      } else if (contributionRatio >= 0.85 && storyPointRatio >= 0.85) {
        achievementScore = 3; // Meets Expectations
      } else if (contributionRatio >= 0.6 && storyPointRatio >= 0.6) {
        achievementScore = 2; // Below Expectations
      } else {
        achievementScore = 1; // Needs Improvement
      }
      
      // Approach & Impact Score (1-5) - Based on quality and balance
      let approachImpactScore = 3;
      
      const defectRatio = avgDefects > 0 ? metric.defectsFixed / avgDefects : 0;
      const hasBalance = metric.storiesCompleted > 0 && metric.defectsFixed > 0;
      const qualityFocus = metric.defectsFixed > metric.storiesCompleted * 0.3; // Good defect/story ratio
      
      if (hasBalance && qualityFocus && defectRatio >= 1.2) {
        approachImpactScore = 5; // Exceptional balance and quality focus
      } else if (hasBalance && defectRatio >= 1.0) {
        approachImpactScore = 4; // Good balance
      } else if (hasBalance || defectRatio >= 0.8) {
        approachImpactScore = 3; // Adequate
      } else if (metric.storiesCompleted > 0 || metric.defectsFixed > 0) {
        approachImpactScore = 2; // Limited scope or imbalanced
      } else {
        approachImpactScore = 1; // Minimal contribution
      }
      
      // Overall Rating (weighted average, slightly favor achievement)
      const overallRating = Number(((achievementScore * 0.6 + approachImpactScore * 0.4)).toFixed(1));

      // Generate achievements based on data - Be specific and realistic
      const achievements: string[] = [];
      
      if (storyPointRatio >= 1.2) {
        achievements.push(`Delivered ${metric.storyPointsCompleted} story points (${((storyPointRatio - 1) * 100).toFixed(0)}% above team average)`);
      } else if (metric.storyPointsCompleted > 0) {
        achievements.push(`Completed ${metric.storiesCompleted} stories totaling ${metric.storyPointsCompleted} story points`);
      }
      
      if (defectRatio >= 1.2) {
        achievements.push(`Resolved ${metric.defectsFixed} defects (${((defectRatio - 1) * 100).toFixed(0)}% above team average)`);
      } else if (metric.defectsFixed > 0) {
        achievements.push(`Fixed ${metric.defectsFixed} defects`);
      }
      
      if (contributionRatio >= 1.3) {
        achievements.push(`Top ${Math.round((1 - contributionRatio + 0.3) * 100)}% performer in the team`);
      }

      // Generate approach & impact points - Be honest and constructive
      const approach: string[] = [];
      const impact: string[] = [];
      
      // Approach feedback based on actual performance
      if (achievementScore >= 4) {
        approach.push('Consistently delivers high-quality work and meets commitments');
        if (hasBalance) {
          approach.push('Demonstrates strong balance between feature development and quality maintenance');
        }
      } else if (achievementScore === 3) {
        approach.push('Meets expectations with consistent delivery');
        if (!hasBalance) {
          approach.push('Could benefit from more balanced focus between features and defect resolution');
        }
      } else {
        approach.push('Needs to improve delivery velocity and consistency');
        if (!hasBalance) {
          approach.push('Should focus on both feature delivery and quality improvements');
        }
      }
      
      // Impact feedback based on contribution
      if (contributionRatio >= 1.2) {
        impact.push('Significant positive impact on team velocity and project success');
      } else if (contributionRatio >= 0.9) {
        impact.push('Solid contribution to team goals and deliverables');
      } else {
        impact.push('Impact on team outcomes could be increased with higher output');
      }
      
      // Quality-specific feedback
      if (qualityFocus && metric.defectsFixed >= avgDefects) {
        impact.push('Strong focus on product quality and technical debt reduction');
      } else if (metric.defectsFixed < avgDefects * 0.5 && metric.storiesCompleted > 0) {
        approach.push('Should allocate more time to defect resolution and quality improvements');
      }

      return {
        engineer: metric.engineer,
        team: metric.assignmentGroup,
        achievementScore,
        approachImpactScore,
        overallRating,
        storyPoints: metric.storyPointsCompleted,
        storiesCompleted: metric.storiesCompleted,
        defectsFixed: metric.defectsFixed,
        overallEffort,
        achievements,
        approach,
        impact,
      };
    });
  }, [engineerMetrics, stories, defects]);

  // Filter and sort
  const filteredReviews = useMemo(() => {
    let filtered = engineerReviews;
    
    // Filter by team
    if (filterTeam !== 'all') {
      filtered = filtered.filter(r => r.team === filterTeam);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(r => 
        r.engineer.toLowerCase().includes(query) ||
        r.team.toLowerCase().includes(query)
      );
    }

    // Sort
    return filtered.sort((a, b) => {
      if (sortBy === 'engineer' || sortBy === 'team') {
        const comparison = a[sortBy].localeCompare(b[sortBy]);
        return sortOrder === 'desc' ? -comparison : comparison;
      } else {
        const aValue = a[sortBy];
        const bValue = b[sortBy];
        const comparison = sortOrder === 'desc' ? bValue - aValue : aValue - bValue;
        return comparison;
      }
    });
  }, [engineerReviews, filterTeam, searchQuery, sortBy, sortOrder]);

  const teams = useMemo(() => 
    Array.from(new Set(engineerMetrics.map(m => m.assignmentGroup))).sort(),
    [engineerMetrics]
  );

  // Copy section to clipboard with rich text support
  const copySection = async (sectionName: string, content: string) => {
    try {
      // Generate HTML content
      let htmlContent = `<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #374151;">`;
      
      if (sectionName === 'All' && selectedEngineer) {
        // Full review with all sections
        htmlContent += `<h1 style="color: #1e40af; margin-bottom: 8px; font-size: 24px; font-weight: bold;">${selectedEngineer.engineer}</h1>`;
        htmlContent += `<p style="color: #6b7280; margin-bottom: 20px; font-size: 14px;">${selectedEngineer.team}</p>`;
        
        // Performance Scores
        htmlContent += `<div style="margin-bottom: 24px; padding: 12px; background-color: #f3f4f6; border-radius: 8px;">`;
        htmlContent += `<h3 style="color: #374151; font-size: 16px; margin-bottom: 12px; font-weight: 600;">Performance Scores</h3>`;
        htmlContent += `<p style="margin: 0;">`;
        htmlContent += `<span style="color: #6b7280;">Overall:</span> <strong style="color: #2563eb;">${selectedEngineer.overallRating}</strong> &nbsp;&nbsp;`;
        htmlContent += `<span style="color: #6b7280;">Achievement:</span> <strong style="color: #2563eb;">${selectedEngineer.achievementScore}</strong> &nbsp;&nbsp;`;
        htmlContent += `<span style="color: #6b7280;">Approach:</span> <strong style="color: #2563eb;">${selectedEngineer.approachImpactScore}</strong>`;
        htmlContent += `</p></div>`;
        
        // Convert markdown to HTML - parse all sections
        const sections = content.split(/^## /gm).filter(s => s.trim());
        sections.forEach(section => {
          const lines = section.split('\n').filter(l => l.trim());
          const title = lines[0].trim();
          const body = lines.slice(1);
          
          htmlContent += `<div style="margin-bottom: 24px;">`;
          htmlContent += `<h2 style="color: #1f2937; font-size: 18px; font-weight: 700; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid #e5e7eb;">${title}</h2>`;
          
          // Process body content
          let inList = false;
          body.forEach(line => {
            line = line.trim();
            if (!line) return;
            
            // Check if it's a bullet point
            if (line.match(/^[\-\*]\s+/)) {
              if (!inList) {
                htmlContent += `<ul style="margin: 0 0 12px 20px; padding: 0;">`;
                inList = true;
              }
              const text = line.replace(/^[\-\*]\s+/, '').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
              htmlContent += `<li style="margin-bottom: 8px; color: #374151;">${text}</li>`;
            } else {
              if (inList) {
                htmlContent += `</ul>`;
                inList = false;
              }
              // Regular paragraph with bold support
              const text = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
              htmlContent += `<p style="margin-bottom: 8px; color: #374151;">${text}</p>`;
            }
          });
          
          if (inList) {
            htmlContent += `</ul>`;
          }
          
          htmlContent += `</div>`;
        });
      } else {
        // Single section - extract from full content
        const extractedContent = extractSection(content, sectionName);
        const lines = extractedContent.split('\n').filter(l => l.trim());
        
        // Remove the ## header line
        const bodyLines = lines.slice(1);
        
        htmlContent += `<h2 style="color: #1f2937; font-size: 18px; font-weight: 700; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid #e5e7eb;">${sectionName}</h2>`;
        
        let inList = false;
        bodyLines.forEach(line => {
          line = line.trim();
          if (!line) return;
          
          if (line.match(/^[\-\*]\s+/)) {
            if (!inList) {
              htmlContent += `<ul style="margin: 0 0 12px 20px; padding: 0;">`;
              inList = true;
            }
            const text = line.replace(/^[\-\*]\s+/, '').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
            htmlContent += `<li style="margin-bottom: 8px; color: #374151;">${text}</li>`;
          } else {
            if (inList) {
              htmlContent += `</ul>`;
              inList = false;
            }
            const text = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
            htmlContent += `<p style="margin-bottom: 8px; color: #374151;">${text}</p>`;
          }
        });
        
        if (inList) {
          htmlContent += `</ul>`;
        }
      }
      
      htmlContent += `</div>`;
      
      // Generate plain text fallback (clean markdown)
      let plainText = '';
      if (sectionName === 'All' && selectedEngineer) {
        plainText += `${selectedEngineer.engineer}\n`;
        plainText += `${selectedEngineer.team}\n\n`;
        plainText += `Performance Scores\n`;
        plainText += `Overall: ${selectedEngineer.overallRating} | Achievement: ${selectedEngineer.achievementScore} | Approach: ${selectedEngineer.approachImpactScore}\n\n`;
        plainText += content;
      } else {
        plainText = extractSection(content, sectionName);
      }
      
      // Copy both HTML and plain text
      const clipboardItem = new ClipboardItem({
        'text/html': new Blob([htmlContent], { type: 'text/html' }),
        'text/plain': new Blob([plainText], { type: 'text/plain' })
      });
      
      await navigator.clipboard.write([clipboardItem]);
      setCopiedSection(sectionName);
      setTimeout(() => setCopiedSection(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
      // Fallback to plain text
      try {
        await navigator.clipboard.writeText(content);
        setCopiedSection(sectionName);
        setTimeout(() => setCopiedSection(null), 2000);
      } catch (fallbackErr) {
        console.error('Fallback copy also failed:', fallbackErr);
      }
    }
  };

  // Extract section content from markdown
  const extractSection = (markdown: string, sectionName: string): string => {
    const sections = markdown.split(/^## /gm).filter(s => s.trim());
    const section = sections.find(s => s.startsWith(sectionName));
    if (section) {
      return `## ${section.trim()}`;
    }
    return '';
  };

  // Format work items summary with proper styling
  const formatWorkItemsSummary = (text: string): string => {
    const lines = text.split('\n');
    let html = '';
    let currentSection = '';
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Main section headers with different colors
      if (line.match(/^Key Features Delivered/)) {
        currentSection = 'features';
        html += `<h3 class="text-base font-bold text-blue-600 mt-6 mb-3 first:mt-0">${line}</h3>`;
      }
      else if (line.match(/^Enhancements & Improvements/)) {
        currentSection = 'enhancements';
        html += `<h3 class="text-base font-bold text-purple-600 mt-6 mb-3">${line}</h3>`;
      }
      else if (line.match(/^Bug Fixes/)) {
        currentSection = 'bugs';
        html += `<h3 class="text-base font-bold text-green-600 mt-6 mb-3">${line}</h3>`;
      }
      // Project area headers (• Project Name (X items))
      else if (line.match(/^•\s+\w/)) {
        html += `<div class="mt-4 mb-2"><span class="text-sm font-semibold text-gray-800">${line}</span></div>`;
      }
      // Individual items (  - Item title)
      else if (line.match(/^\s+-\s+/)) {
        const content = line.replace(/^\s+-\s+/, '');
        html += `<div class="ml-6 text-sm text-gray-700 leading-relaxed mb-1">• ${content}</div>`;
      }
      // Summary lines ([... list ALL X items ...])
      else if (line.match(/\[\.\.\. list ALL/)) {
        html += `<div class="ml-6 text-xs text-gray-500 italic mb-1">${line.trim()}</div>`;
      }
      // Empty lines
      else if (line.trim() === '') {
        // Skip empty lines for compact layout
      }
      // Any other text
      else if (line.trim()) {
        html += `<p class="text-sm text-gray-700 mb-2">${line}</p>`;
      }
    }
    
    return html;
  };

  // Enhanced markdown renderer with better formatting and copy buttons
  const renderMarkdown = (markdown: string): string => {
    let html = markdown;
    
    // Headers with icons and copy buttons
    html = html.replace(/^## Key Achievements$/gm, '<h2 class="text-xl font-bold text-gray-900 mt-6 mb-4 pb-2 border-b-2 border-blue-200 flex items-center justify-between group"><span class="flex items-center gap-2"><span class="text-blue-600">🎯</span>Key Achievements</span><button onclick="window.copySection(\'Key Achievements\')" class="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-1 text-xs bg-blue-50 text-blue-600 rounded hover:bg-blue-100 flex items-center gap-1"><svg class=\'w-3.5 h-3.5\' fill=\'none\' viewBox=\'0 0 24 24\' stroke=\'currentColor\'><path stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'2\' d=\'M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z\' /></svg>Copy</button></h2>');
    html = html.replace(/^## Approach & Working Style$/gm, '<h2 class="text-xl font-bold text-gray-900 mt-6 mb-4 pb-2 border-b-2 border-purple-200 flex items-center justify-between group"><span class="flex items-center gap-2"><span class="text-purple-600">⭐</span>Approach & Working Style</span><button onclick="window.copySection(\'Approach & Working Style\')" class="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-1 text-xs bg-purple-50 text-purple-600 rounded hover:bg-purple-100 flex items-center gap-1"><svg class=\'w-3.5 h-3.5\' fill=\'none\' viewBox=\'0 0 24 24\' stroke=\'currentColor\'><path stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'2\' d=\'M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z\' /></svg>Copy</button></h2>');
    html = html.replace(/^## Impact & Outcomes$/gm, '<h2 class="text-xl font-bold text-gray-900 mt-6 mb-4 pb-2 border-b-2 border-green-200 flex items-center justify-between group"><span class="flex items-center gap-2"><span class="text-green-600">📊</span>Impact & Outcomes</span><button onclick="window.copySection(\'Impact & Outcomes\')" class="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-1 text-xs bg-green-50 text-green-600 rounded hover:bg-green-100 flex items-center gap-1"><svg class=\'w-3.5 h-3.5\' fill=\'none\' viewBox=\'0 0 24 24\' stroke=\'currentColor\'><path stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'2\' d=\'M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z\' /></svg>Copy</button></h2>');
    html = html.replace(/^## Overall Summary$/gm, '<h2 class="text-xl font-bold text-gray-900 mt-6 mb-4 pb-2 border-b-2 border-gray-300 flex items-center justify-between group"><span class="flex items-center gap-2"><span class="text-gray-600">📝</span>Overall Summary</span><button onclick="window.copySection(\'Overall Summary\')" class="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-1 text-xs bg-gray-50 text-gray-600 rounded hover:bg-gray-100 flex items-center gap-1"><svg class=\'w-3.5 h-3.5\' fill=\'none\' viewBox=\'0 0 24 24\' stroke=\'currentColor\'><path stroke-linecap=\'round\' stroke-linejoin=\'round\' stroke-width=\'2\' d=\'M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z\' /></svg>Copy</button></h2>');
    html = html.replace(/^## (.+)$/gm, '<h2 class="text-xl font-bold text-gray-900 mt-6 mb-4 pb-2 border-b-2 border-gray-200">$1</h2>');
    
    // Bold text with better styling
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-gray-900 bg-gray-100 px-1 rounded">$1</strong>');
    
    // Code-like text (backticks)
    html = html.replace(/`(.+?)`/g, '<code class="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded text-sm font-mono">$1</code>');
    
    // Split into lines for processing
    const lines = html.split('\n');
    const processed: string[] = [];
    let inList = false;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line.startsWith('- ')) {
        if (!inList) {
          processed.push('<ul class="space-y-3 mb-6 ml-2">');
          inList = true;
        }
        const content = line.substring(2);
        processed.push(`<li class="flex items-start gap-3 text-gray-700 leading-relaxed"><span class="text-blue-500 font-bold mt-1 flex-shrink-0">•</span><span class="flex-1">${content}</span></li>`);
      } else if (line.startsWith('<h2')) {
        if (inList) {
          processed.push('</ul>');
          inList = false;
        }
        processed.push(line);
      } else if (line.length > 0 && !line.startsWith('<')) {
        if (inList) {
          processed.push('</ul>');
          inList = false;
        }
        processed.push(`<p class="text-gray-700 leading-relaxed mb-4 text-justify">${line}</p>`);
      } else if (line.length > 0) {
        processed.push(line);
      }
    }
    
    if (inList) {
      processed.push('</ul>');
    }
    
    return processed.join('');
  };

  // Generate AI summary for a single engineer
  const generateEngineerSummary = async (engineerName: string) => {
    const engineerStories = stories.filter(s => s.assignee === engineerName);
    const engineerDefects = defects.filter(d => d.assignee === engineerName);

    if (engineerStories.length === 0 && engineerDefects.length === 0) {
      return 'No work items found for this engineer.';
    }

    try {
      const stored = localStorage.getItem('app_settings');
      const settings = stored ? JSON.parse(stored) : {};
      
      const response = await fetch('/api/engineer-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          engineer: engineerName,
          stories: engineerStories,
          defects: engineerDefects,
          azureOpenAIEndpoint: settings.azureOpenAIEndpoint,
          azureOpenAIKey: settings.azureOpenAIKey,
          azureOpenAIDeployment: settings.azureOpenAIDeployment,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API Error:', errorData);
        throw new Error(errorData.error || 'Failed to generate summary');
      }

      const data = await response.json();
      return data.summary;
    } catch (error) {
      console.error('Error generating summary:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate AI summary. Please try again.';
      return errorMessage;
    }
  };

  // Generate AI-powered work items summary
  const generateWorkItemsSummary = async (engineerName: string) => {
    const engineerStories = stories.filter(s => s.assignee === engineerName);
    const engineerDefects = defects.filter(d => d.assignee === engineerName);

    if (engineerStories.length === 0 && engineerDefects.length === 0) {
      return 'No work items found for this engineer.';
    }

    try {
      const stored = localStorage.getItem('app_settings');
      const settings = stored ? JSON.parse(stored) : {};
      
      const response = await fetch('/api/work-items-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          engineer: engineerName,
          stories: engineerStories,
          defects: engineerDefects,
          azureOpenAIEndpoint: settings.azureOpenAIEndpoint,
          azureOpenAIKey: settings.azureOpenAIKey,
          azureOpenAIDeployment: settings.azureOpenAIDeployment,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API Error:', errorData);
        throw new Error(errorData.error || 'Failed to generate work items summary');
      }

      const data = await response.json();
      return data.summary;
    } catch (error) {
      console.error('Error generating work items summary:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate work items summary. Please try again.';
      return errorMessage;
    }
  };

  // Generate summary for individual engineer
  const handleGenerateSummary = async (engineer: string) => {
    // Set both as generating
    setAiSummaries(prev => ({ ...prev, [engineer]: 'generating' }));
    setAiWorkItemsSummaries(prev => ({ ...prev, [engineer]: 'generating' }));
    
    // Generate performance review summary
    const summary = await generateEngineerSummary(engineer);
    setAiSummaries(prev => ({ ...prev, [engineer]: summary }));
    // Save to database
    await saveSummaryToDatabase(engineer, 'performance_review', summary);
    
    // Generate work items summary
    const workItemsSummary = await generateWorkItemsSummary(engineer);
    setAiWorkItemsSummaries(prev => ({ ...prev, [engineer]: workItemsSummary }));
    // Save to database
    await saveSummaryToDatabase(engineer, 'work_items', workItemsSummary);
  };

  // Generate only work items summary
  const handleGenerateWorkItemsSummary = async (engineer: string) => {
    setAiWorkItemsSummaries(prev => ({ ...prev, [engineer]: 'generating' }));
    
    const workItemsSummary = await generateWorkItemsSummary(engineer);
    setAiWorkItemsSummaries(prev => ({ ...prev, [engineer]: workItemsSummary }));
    // Save to database
    await saveSummaryToDatabase(engineer, 'work_items', workItemsSummary);
  };

  // Generate summaries for all engineers
  const handleGenerateAllSummaries = async () => {
    setGeneratingAll(true);
    const engineers = filteredReviews.map(r => r.engineer);
    
    for (const engineer of engineers) {
      if (!aiSummaries[engineer] || aiSummaries[engineer] === 'generating') {
        await handleGenerateSummary(engineer);
      }
    }
    
    setGeneratingAll(false);
  };

  // Extract sprint number from sprint name (e.g., "AE-RPA-JV-Sprint-350" -> "350")
  const extractSprintNumber = (sprintName: string): string => {
    const match = sprintName.match(/\d+/);
    return match ? match[0] : sprintName;
  };

  // Calculate performance timeline data by sprint for selected engineer
  const getPerformanceTimeline = (engineerName: string) => {
    const engineerStories = stories.filter(s => s.assignee === engineerName);
    const engineerDefects = defects.filter(d => d.assignee === engineerName);

    // Group by sprint
    const sprintData: Record<string, { 
      sprint: string;
      sprintNumber: string;
      storyPoints: number; 
      storiesCompleted: number;
      defectsFixed: number;
      totalWork: number;
    }> = {};

    // Process stories
    engineerStories.forEach(story => {
      const sprint = story.sprint || 'Unassigned';
      if (!sprintData[sprint]) {
        sprintData[sprint] = { 
          sprint, 
          sprintNumber: extractSprintNumber(sprint),
          storyPoints: 0, 
          storiesCompleted: 0, 
          defectsFixed: 0, 
          totalWork: 0 
        };
      }
      if (['Complete', 'Done', 'Completed', 'Closed'].includes(story.state)) {
        sprintData[sprint].storyPoints += story.storyPoints || 0;
        sprintData[sprint].storiesCompleted += 1;
        sprintData[sprint].totalWork += 1;
      }
    });

    // Process defects (group by target version since defects don't have sprint)
    engineerDefects.forEach(defect => {
      // Try to match defect to sprint by finding stories in same version
      const matchingStory = engineerStories.find(s => s.targetVersion === defect.targetVersion);
      const sprint = matchingStory?.sprint || 'Unassigned';
      
      if (!sprintData[sprint]) {
        sprintData[sprint] = { 
          sprint, 
          sprintNumber: extractSprintNumber(sprint),
          storyPoints: 0, 
          storiesCompleted: 0, 
          defectsFixed: 0, 
          totalWork: 0 
        };
      }
      if (['Complete', 'Done', 'Completed', 'Closed', 'Resolved', 'Fixed'].includes(defect.state)) {
        sprintData[sprint].defectsFixed += 1;
        sprintData[sprint].totalWork += 1;
      }
    });

    // Convert to array and sort by sprint number numerically
    const sortedData = Object.values(sprintData)
      .filter(d => d.sprint !== 'Unassigned')
      .sort((a, b) => {
        const numA = parseInt(a.sprintNumber) || 0;
        const numB = parseInt(b.sprintNumber) || 0;
        return numA - numB;
      })
      .slice(-12); // Last 12 sprints for better visualization

    // Fill in missing sprint numbers with zeros
    if (sortedData.length === 0) return [];
    
    const minSprint = parseInt(sortedData[0].sprintNumber);
    const maxSprint = parseInt(sortedData[sortedData.length - 1].sprintNumber);
    const filledData = [];
    
    for (let i = minSprint; i <= maxSprint; i++) {
      const existing = sortedData.find(d => parseInt(d.sprintNumber) === i);
      if (existing) {
        filledData.push(existing);
      } else {
        // Add missing sprint with zero values
        filledData.push({
          sprint: `Sprint-${i}`,
          sprintNumber: i.toString(),
          storyPoints: 0,
          storiesCompleted: 0,
          defectsFixed: 0,
          totalWork: 0
        });
      }
    }
    
    return filledData;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Individual Performance
          </h1>
          <p className="text-gray-600">
            Comprehensive evaluation of engineer achievements, approach, and impact
          </p>
        </div>

        {/* Filters and Sort */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6 border border-gray-200">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Engineer
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name or team..."
                  className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 pl-10"
                />
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>

            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Team
              </label>
              <select
                value={filterTeam}
                onChange={(e) => setFilterTeam(e.target.value)}
                className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              >
                <option value="all">All Teams ({engineerReviews.length})</option>
                {teams.map(team => (
                  <option key={team} value={team}>
                    {team} ({engineerReviews.filter(r => r.team === team).length})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 min-w-[200px]">
              <div className="text-sm font-medium text-gray-700 mb-2">Summary</div>
              <div className="text-2xl font-bold text-blue-600">
                {filteredReviews.length} Engineers
              </div>
            </div>

            <div className="flex-1 min-w-[200px]">
              <div className="text-sm font-medium text-gray-700 mb-2">AI Summaries</div>
              <button
                onClick={handleGenerateAllSummaries}
                disabled={generatingAll}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm flex items-center gap-2"
              >
                {generatingAll ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Generating...
                  </>
                ) : (
                  <>
                    ✨ Generate All Summaries
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Engineer Data Grid */}
        <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th 
                    className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap"
                    onClick={() => {
                      if (sortBy === 'engineer') {
                        setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
                      } else {
                        setSortBy('engineer');
                        setSortOrder('desc');
                      }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      Engineer
                      {sortBy === 'engineer' && (
                        <span>{sortOrder === 'desc' ? '↓' : '↑'}</span>
                      )}
                    </div>
                  </th>
                  <th 
                    className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap"
                    onClick={() => {
                      if (sortBy === 'team') {
                        setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
                      } else {
                        setSortBy('team');
                        setSortOrder('desc');
                      }
                    }}
                  >
                    <div className="flex items-center gap-1">
                      Team
                      {sortBy === 'team' && (
                        <span>{sortOrder === 'desc' ? '↓' : '↑'}</span>
                      )}
                    </div>
                  </th>
                  <th 
                    className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap"
                    onClick={() => {
                      if (sortBy === 'storyPoints') {
                        setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
                      } else {
                        setSortBy('storyPoints');
                        setSortOrder('desc');
                      }
                    }}
                  >
                    <div className="flex items-center justify-center gap-1">
                      Story Points
                      {sortBy === 'storyPoints' && (
                        <span>{sortOrder === 'desc' ? '↓' : '↑'}</span>
                      )}
                    </div>
                  </th>
                  <th 
                    className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap"
                    onClick={() => {
                      if (sortBy === 'storiesCompleted') {
                        setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
                      } else {
                        setSortBy('storiesCompleted');
                        setSortOrder('desc');
                      }
                    }}
                  >
                    <div className="flex items-center justify-center gap-1">
                      Stories
                      {sortBy === 'storiesCompleted' && (
                        <span>{sortOrder === 'desc' ? '↓' : '↑'}</span>
                      )}
                    </div>
                  </th>
                  <th 
                    className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap"
                    onClick={() => {
                      if (sortBy === 'defectsFixed') {
                        setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
                      } else {
                        setSortBy('defectsFixed');
                        setSortOrder('desc');
                      }
                    }}
                  >
                    <div className="flex items-center justify-center gap-1">
                      Defects
                      {sortBy === 'defectsFixed' && (
                        <span>{sortOrder === 'desc' ? '↓' : '↑'}</span>
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                    Quality
                  </th>
                  <th 
                    className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap"
                    onClick={() => {
                      if (sortBy === 'overallEffort') {
                        setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
                      } else {
                        setSortBy('overallEffort');
                        setSortOrder('desc');
                      }
                    }}
                  >
                    <div className="flex items-center justify-center gap-1">
                      Overall Effort
                      {sortBy === 'overallEffort' && (
                        <span>{sortOrder === 'desc' ? '↓' : '↑'}</span>
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                    Status
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredReviews.map((review) => (
                  <tr 
                    key={review.engineer}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="relative flex-shrink-0">
                          {/* Spinning ring while generating */}
                          {aiSummaries[review.engineer] === 'generating' && (
                            <svg className="absolute inset-0 w-8 h-8 animate-spin" viewBox="0 0 32 32">
                              <circle 
                                cx="16" 
                                cy="16" 
                                r="14" 
                                fill="none" 
                                stroke="currentColor" 
                                strokeWidth="2" 
                                strokeDasharray="80" 
                                strokeDashoffset="60"
                                className="text-blue-500"
                              />
                            </svg>
                          )}
                          {/* Person icon - changes color based on status */}
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                            aiSummaries[review.engineer] && aiSummaries[review.engineer] !== 'generating'
                              ? 'bg-emerald-100'
                              : 'bg-blue-100'
                          }`}>
                            <svg className={`w-5 h-5 transition-colors ${
                              aiSummaries[review.engineer] && aiSummaries[review.engineer] !== 'generating'
                                ? 'text-emerald-600'
                                : 'text-blue-600'
                            }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                          </div>
                        </div>
                        <div className="font-semibold text-gray-900 text-sm">{review.engineer}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-sm text-gray-600">{review.team}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <div className="text-base text-blue-600">{review.storyPoints}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <div className="text-base text-purple-600">{review.storiesCompleted}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <div className="text-base text-green-600">{review.defectsFixed}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <div className="text-xs text-gray-400">
                        N/A
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <div className={`text-xl font-bold ${
                        review.overallEffort >= 400 ? 'text-green-600' :
                        review.overallEffort >= 300 ? 'text-blue-600' :
                        review.overallEffort >= 200 ? 'text-yellow-600' :
                        'text-orange-600'
                      }`}>
                        {review.overallEffort}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        review.overallEffort >= 400 ? 'bg-green-100 text-green-800' :
                        review.overallEffort >= 300 ? 'bg-blue-100 text-blue-800' :
                        review.overallEffort >= 200 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-orange-100 text-orange-800'
                      }`}>
                        {review.overallEffort >= 400 ? '✓ Exceptional' :
                         review.overallEffort >= 300 ? '✓ Strong' :
                         review.overallEffort >= 200 ? '○ Solid' :
                         '△ Developing'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <button
                        onClick={() => setSelectedEngineer(review)}
                        className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                      >
                        View Details →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Empty State */}
          {filteredReviews.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No engineers found matching the selected filters
            </div>
          )}
        </div>

        {/* Detailed Review Modal - Proper Structure */}
        {selectedEngineer && (() => {
          // Get work items for the selected engineer - filter by assignee only
          const engineerStories = stories.filter((s: Story) => s.assignee === selectedEngineer.engineer);
          const engineerDefects = defects.filter((d: Defect) => d.assignee === selectedEngineer.engineer);
          
          // Improved categorization logic
          const features: Story[] = [];
          const enhancements: Story[] = [];
          const otherStories: Story[] = [];
          
          engineerStories.forEach((s: Story) => {
            const type = s.type.toLowerCase();
            const title = s.title.toLowerCase();
            
            // Features: New functionality, capabilities, or major additions
            if (type.includes('feature') || 
                type.includes('new') ||
                title.includes('new feature') ||
                title.includes('implement') ||
                title.includes('add ') ||
                title.includes('create ') ||
                title.includes('build ')) {
              features.push(s);
            }
            // Enhancements: Improvements to existing functionality
            else if (type.includes('enhancement') ||
                     type.includes('improvement') ||
                     type.includes('improve') ||
                     type.includes('enhance') ||
                     type.includes('optimize') ||
                     type.includes('refactor') ||
                     title.includes('improve') ||
                     title.includes('enhance') ||
                     title.includes('optimize') ||
                     title.includes('update') ||
                     title.includes('upgrade')) {
              enhancements.push(s);
            }
            // Other stories (spikes, tasks, etc.)
            else {
              otherStories.push(s);
            }
          });
          
          const bugs = engineerDefects;
          
          // Calculate summary
          const totalStories = engineerStories.length;
          const totalPoints = engineerStories.reduce((sum: number, s: Story) => sum + s.storyPoints, 0);
          const totalBugs = engineerDefects.length;
          
          return (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-8 z-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full h-[90vh] flex flex-col overflow-hidden">
              {/* Fixed Header - Simplified */}
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-4 text-white flex-shrink-0 border-b-4 border-blue-800">
                <div className="flex items-center justify-between">
                  {/* Left: Name and Team */}
                  <div>
                    <h2 className="text-xl font-bold">{selectedEngineer.engineer}</h2>
                    <p className="text-xs text-blue-100 mt-0.5">{selectedEngineer.team}</p>
                  </div>

                  {/* Right: Action Buttons */}
                  <div className="flex items-center gap-2">
                  {aiSummaries[selectedEngineer.engineer] && aiSummaries[selectedEngineer.engineer] !== 'generating' && (
                    <button
                      onClick={() => copySection('All', aiSummaries[selectedEngineer.engineer])}
                      className="px-3 py-1.5 bg-white bg-opacity-20 hover:bg-opacity-30 text-white rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors border border-white border-opacity-30"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      {copiedSection === 'All' ? 'Copied!' : 'Copy All'}
                    </button>
                  )}
                  <button
                    onClick={() => handleGenerateSummary(selectedEngineer.engineer)}
                    disabled={aiSummaries[selectedEngineer.engineer] === 'generating'}
                    className="px-3 py-1.5 bg-white bg-opacity-20 hover:bg-opacity-30 text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium flex items-center gap-1.5 transition-colors border border-white border-opacity-30"
                  >
                    {aiSummaries[selectedEngineer.engineer] === 'generating' ? (
                      <>
                        <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Generating...
                      </>
                    ) : aiSummaries[selectedEngineer.engineer] ? (
                      <>
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        Regenerate
                      </>
                    ) : (
                      <>
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        Generate AI Review
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setSelectedEngineer(null)}
                    className="text-white hover:bg-white hover:bg-opacity-20 rounded-lg p-1.5 transition-colors flex-shrink-0"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                  </div>
                </div>
              </div>

              {/* Tab Navigation */}
              <div className="border-b border-gray-200 bg-white px-8">
                <nav className="flex gap-6">
                  <button
                    onClick={() => setActiveModalTab('overview')}
                    className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                      activeModalTab === 'overview'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    📊 Overview
                  </button>
                  <button
                    onClick={() => setActiveModalTab('workitems')}
                    className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                      activeModalTab === 'workitems'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    📋 Stories
                  </button>
                </nav>
              </div>

              {/* Scrollable Body */}
              <div className="overflow-y-auto flex-1 bg-gray-50">
                <div className="p-8 space-y-6">
                  {/* Overview Tab */}
                  {activeModalTab === 'overview' && (
                  <>
                  {/* Performance Timeline Chart */}
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-5 py-3 border-b border-gray-200">
                      <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                        <span className="text-lg">📈</span>
                        <span>Performance Timeline</span>
                      </h3>
                    </div>
                    <div className="p-6">
                    {(() => {
                      const timelineData = getPerformanceTimeline(selectedEngineer.engineer);
                      if (timelineData.length === 0) {
                        return (
                          <div className="text-center py-8 text-gray-500">
                            No sprint data available for this engineer
                          </div>
                        );
                      }

                      const storyPointValues = timelineData.map(d => d.storyPoints);
                      const maxStoryPoints = storyPointValues.length
                        ? Math.max(...storyPointValues)
                        : 0;

                      return (
                        <ResponsiveContainer width="100%" height={300}>
                          <LineChart
                            data={timelineData}
                            margin={{ top: 20, right: 30, left: 10, bottom: 25 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                            <XAxis 
                              dataKey="sprintNumber" 
                              tick={{ fontSize: 12 }}
                              label={{ value: 'Sprint', position: 'insideBottom', offset: -5 }}
                            />
                            <YAxis tick={{ fontSize: 12 }} />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: 'white', 
                                border: '1px solid #e5e7eb',
                                borderRadius: '8px',
                                padding: '12px'
                              }}
                              labelFormatter={(value) => {
                                const data = timelineData.find(d => d.sprintNumber === value);
                                return data ? data.sprint : value;
                              }}
                            />
                            <Legend 
                              wrapperStyle={{ paddingTop: '20px' }}
                              iconType="line"
                            />
                            <Line 
                              type="monotone" 
                              dataKey="storyPoints" 
                              stroke="#3b82f6" 
                              strokeWidth={2}
                              name="Story Points"
                              dot={(props: any) => {
                                const { cx, cy, value, index } = props;
                                const v = typeof value === 'number' ? value : 0;
                                const minR = 4;
                                const maxR = 10;
                                const ratio = maxStoryPoints > 0 ? Math.max(v, 0) / maxStoryPoints : 0;
                                const r = minR + ratio * (maxR - minR);

                                return (
                                  <circle
                                    key={`dot-${index}`}
                                    cx={cx}
                                    cy={cy}
                                    r={r}
                                    stroke="#3b82f6"
                                    strokeWidth={2}
                                    fill="#3b82f6"
                                    fillOpacity={0.85}
                                  />
                                );
                              }}
                              activeDot={{ r: 11, stroke: '#3b82f6', strokeWidth: 2, fill: '#3b82f6', fillOpacity: 1 }}
                              connectNulls={false}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="storiesCompleted" 
                              stroke="#8b5cf6" 
                              strokeWidth={2}
                              name="Stories Completed"
                              dot={{ r: 5, stroke: '#8b5cf6', strokeWidth: 2, fill: '#ffffff' }}
                              activeDot={{ r: 7, stroke: '#8b5cf6', strokeWidth: 2, fill: '#ffffff' }}
                              connectNulls={false}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="defectsFixed" 
                              stroke="#10b981" 
                              strokeWidth={2}
                              name="Defects Fixed"
                              dot={{ r: 5, stroke: '#10b981', strokeWidth: 2, fill: '#ffffff' }}
                              activeDot={{ r: 7, stroke: '#10b981', strokeWidth: 2, fill: '#ffffff' }}
                              connectNulls={false}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      );
                    })()}
                    </div>
                  </div>

                  {/* AI-Generated Content - Below Chart */}
                  {aiSummaries[selectedEngineer.engineer] && aiSummaries[selectedEngineer.engineer] !== 'generating' ? (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                      <div className="p-6">
                        <div className="prose prose-sm max-w-none">
                          <div 
                            className="markdown-content"
                            dangerouslySetInnerHTML={{ __html: renderMarkdown(aiSummaries[selectedEngineer.engineer]) }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : aiSummaries[selectedEngineer.engineer] === 'generating' ? (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                      <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-12 flex flex-col items-center justify-center">
                        <svg className="animate-spin h-12 w-12 text-purple-600 mb-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <p className="text-lg font-semibold text-gray-900 mb-2">Analyzing Performance...</p>
                        <p className="text-sm text-gray-600">Reviewing work items and generating comprehensive performance review</p>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                      <div className="bg-gradient-to-br from-gray-50 to-blue-50 p-12 text-center">
                        <div className="text-6xl mb-4">🤖</div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">AI-Powered Performance Review</h3>
                        <p className="text-gray-600 mb-4">
                          Generate a comprehensive review including Key Achievements, Approach & Working Style, Impact & Outcomes, and an Overall Summary
                        </p>
                        <p className="text-sm text-gray-500">
                          Click the "Generate AI Review" button above to analyze {selectedEngineer.engineer}'s work items
                        </p>
                      </div>
                    </div>
                  )}
                  </>
                  )}

                  {/* Work Items Tab */}
                  {activeModalTab === 'workitems' && (
                  <>
                    {/* Work Items Sub-Tabs */}
                    <div className="bg-white border-b border-gray-200 -mt-8 -mx-8 px-8 mb-6">
                      <nav className="flex gap-6">
                        <button
                          onClick={() => setWorkItemsSubTab('summary')}
                          className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                            workItemsSubTab === 'summary'
                              ? 'border-blue-600 text-blue-600'
                              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                          }`}
                        >
                          📊 Summary
                        </button>
                        <button
                          onClick={() => setWorkItemsSubTab('features')}
                          className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                            workItemsSubTab === 'features'
                              ? 'border-blue-600 text-blue-600'
                              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                          }`}
                        >
                          ✨ Features ({features.length})
                        </button>
                        <button
                          onClick={() => setWorkItemsSubTab('enhancements')}
                          className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                            workItemsSubTab === 'enhancements'
                              ? 'border-blue-600 text-blue-600'
                              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                          }`}
                        >
                          🚀 Enhancements ({enhancements.length})
                        </button>
                        <button
                          onClick={() => setWorkItemsSubTab('bugs')}
                          className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                            workItemsSubTab === 'bugs'
                              ? 'border-blue-600 text-blue-600'
                              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                          }`}
                        >
                          🐛 Bugs ({bugs.length})
                        </button>
                      </nav>
                    </div>

                    {/* Summary Sub-Tab */}
                    {workItemsSubTab === 'summary' && (
                    <>
                    {/* Summary Stats */}
                    <div className="grid grid-cols-3 gap-4 mb-6">
                      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
                        <div className="text-sm text-gray-600 mb-1">Total Stories</div>
                        <div className="text-2xl font-bold text-blue-600">{totalStories}</div>
                      </div>
                      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
                        <div className="text-sm text-gray-600 mb-1">Story Points</div>
                        <div className="text-2xl font-bold text-purple-600">{totalPoints}</div>
                      </div>
                      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
                        <div className="text-sm text-gray-600 mb-1">Bugs Fixed</div>
                        <div className="text-2xl font-bold text-green-600">{totalBugs}</div>
                      </div>
                    </div>

                    {/* AI-Generated Summary */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-5 py-3 border-b border-gray-200">
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                            <span className="text-lg">🤖</span>
                            <span>AI-Generated Work Summary</span>
                          </h3>
                          <button
                            onClick={() => handleGenerateWorkItemsSummary(selectedEngineer.engineer)}
                            disabled={aiWorkItemsSummaries[selectedEngineer.engineer] === 'generating'}
                            className="p-1.5 hover:bg-blue-100 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            title={aiWorkItemsSummaries[selectedEngineer.engineer] ? 'Regenerate Work Summary' : 'Generate Work Summary'}
                          >
                            {aiWorkItemsSummaries[selectedEngineer.engineer] === 'generating' ? (
                              <svg className="animate-spin h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                            ) : (
                              <svg className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                            )}
                          </button>
                        </div>
                      </div>
                      <div className="p-6">
                        {aiWorkItemsSummaries[selectedEngineer.engineer] && aiWorkItemsSummaries[selectedEngineer.engineer] !== 'generating' ? (
                          <div className="work-items-summary">
                            <div
                              dangerouslySetInnerHTML={{ __html: formatWorkItemsSummary(aiWorkItemsSummaries[selectedEngineer.engineer]) }}
                            />
                          </div>
                        ) : aiWorkItemsSummaries[selectedEngineer.engineer] === 'generating' ? (
                          <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-12 flex flex-col items-center justify-center">
                            <svg className="animate-spin h-12 w-12 text-purple-600 mb-4" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <p className="text-lg font-semibold text-gray-900 mb-2">Analyzing Work Items...</p>
                            <p className="text-sm text-gray-600">Categorizing features, enhancements, and bugs</p>
                          </div>
                        ) : (
                          <div className="bg-gradient-to-br from-gray-50 to-blue-50 p-12 text-center">
                            <div className="text-6xl mb-4">📋</div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">AI-Powered Work Items Analysis</h3>
                            <p className="text-gray-600 mb-4">
                              Generate a comprehensive summary of features, enhancements, and bugs with intelligent categorization
                            </p>
                            <p className="text-sm text-gray-500">
                              Click the "Generate AI Review" button above to analyze {selectedEngineer.engineer}'s work items
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                    </>
                    )}

                    {/* Features Sub-Tab */}
                    {workItemsSubTab === 'features' && (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-5 py-3 border-b border-gray-200">
                        <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                          <span className="text-lg">✨</span>
                          <span>Features ({features.length})</span>
                        </h3>
                      </div>
                      <div className="p-4">
                        {features.length > 0 ? (
                          <div className="space-y-2">
                            {features.map(story => (
                              <div key={story.id} className="flex items-start gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
                                <span className="text-blue-600 font-mono text-sm font-medium flex-shrink-0">{story.id}</span>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm text-gray-900 font-medium">{story.title}</p>
                                  <div className="flex items-center gap-3 mt-1">
                                    <span className="text-xs text-gray-500">{story.epic}</span>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-xs font-medium text-purple-600">{story.storyPoints} pts</span>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-xs text-gray-500">{story.sprint}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <p className="text-sm text-gray-500 mb-3">No features found</p>
                            {!aiSummaries[selectedEngineer.engineer] && (
                              <p className="text-xs text-gray-400">
                                💡 Generate AI Review to get detailed insights about work items
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    )}

                    {/* Enhancements Sub-Tab */}
                    {workItemsSubTab === 'enhancements' && (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                      <div className="bg-gradient-to-r from-purple-50 to-pink-50 px-5 py-3 border-b border-gray-200">
                        <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                          <span className="text-lg">🚀</span>
                          <span>Enhancements ({enhancements.length})</span>
                        </h3>
                      </div>
                      <div className="p-4">
                        {enhancements.length > 0 ? (
                          <div className="space-y-2">
                            {enhancements.map(story => (
                              <div key={story.id} className="flex items-start gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
                                <span className="text-purple-600 font-mono text-sm font-medium flex-shrink-0">{story.id}</span>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm text-gray-900 font-medium">{story.title}</p>
                                  <div className="flex items-center gap-3 mt-1">
                                    <span className="text-xs text-gray-500">{story.epic}</span>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-xs font-medium text-purple-600">{story.storyPoints} pts</span>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-xs text-gray-500">{story.sprint}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <p className="text-sm text-gray-500 mb-3">No enhancements found</p>
                            {!aiSummaries[selectedEngineer.engineer] && (
                              <p className="text-xs text-gray-400">
                                💡 Generate AI Review to get detailed insights about work items
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    )}

                    {/* Bugs Sub-Tab */}
                    {workItemsSubTab === 'bugs' && (
                    <>
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                      <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-5 py-3 border-b border-gray-200">
                        <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                          <span className="text-lg">🐛</span>
                          <span>Bugs Fixed ({bugs.length})</span>
                        </h3>
                      </div>
                      <div className="p-4">
                        {bugs.length > 0 ? (
                          <div className="space-y-2">
                            {bugs.map(defect => (
                              <div key={defect.id} className="flex items-start gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors">
                                <span className="text-green-600 font-mono text-sm font-medium flex-shrink-0">{defect.id}</span>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm text-gray-900 font-medium">{defect.title}</p>
                                  <div className="flex items-center gap-3 mt-1">
                                    <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                                      defect.severity === 'Critical' ? 'bg-red-100 text-red-700' :
                                      defect.severity === 'High' ? 'bg-orange-100 text-orange-700' :
                                      defect.severity === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                                      'bg-gray-100 text-gray-700'
                                    }`}>{defect.severity}</span>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-xs text-gray-500">{defect.classification}</span>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-xs font-medium text-purple-600">{defect.storyPoints} pts</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <p className="text-sm text-gray-500 mb-3">No bugs found</p>
                            {!aiSummaries[selectedEngineer.engineer] && (
                              <p className="text-xs text-gray-400">
                                💡 Generate AI Review to get detailed insights about work items
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    </>
                    )}
                  </>
                  )}
                </div>
              </div>
            </div>
          </div>
          );
        })()}
      </div>
    </div>
  );
}
