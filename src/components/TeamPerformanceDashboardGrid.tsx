import { useState, useMemo, useEffect } from 'react';
import { Story, Defect, TeamMetrics } from '../types';
import { getTeamDisplayName } from '../utils/teamNames';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface TeamPerformanceDashboardGridProps {
  teamMetrics: TeamMetrics[];
  stories: Story[];
  defects: Defect[];
}

interface TeamSummary {
  team: string;
  summary: string;
  workItemsSummary: string;
}

export default function TeamPerformanceDashboardGrid({
  teamMetrics,
  stories,
  defects,
}: TeamPerformanceDashboardGridProps) {
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'stories'>('overview');
  const [workItemsSubTab, setWorkItemsSubTab] = useState<'summary' | 'features' | 'enhancements' | 'defects'>('summary');
  const [teamSummaries, setTeamSummaries] = useState<Record<string, TeamSummary>>({});
  const [loadingSummary, setLoadingSummary] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<keyof TeamMetrics>('avgContributionScore');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchTerm, setSearchTerm] = useState('');

  // Load saved team summaries from database on mount
  useEffect(() => {
    const loadTeamSummaries = async () => {
      try {
        const teamNames = teamMetrics.map(t => t.team);
        const response = await fetch('/api/ai-summaries/get', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ teamNames }),
        });

        if (response.ok) {
          const data = await response.json();
          const loadedSummaries: Record<string, TeamSummary> = {};

          // Transform database format to component format
          if (data.teams) {
            Object.entries(data.teams).forEach(([teamName, summaries]: [string, any]) => {
              if (summaries.performance_review || summaries.work_items) {
                loadedSummaries[teamName] = {
                  team: teamName,
                  summary: summaries.performance_review || '',
                  workItemsSummary: summaries.work_items || '',
                };
              }
            });
          }

          setTeamSummaries(loadedSummaries);
          console.log(`✓ Loaded ${Object.keys(loadedSummaries).length} team summaries from database`);
        }
      } catch (error) {
        console.error('Error loading team summaries from database:', error);
      }
    };

    if (teamMetrics.length > 0) {
      loadTeamSummaries();
    }
  }, [teamMetrics]);

  // Filter and sort teams
  const filteredAndSortedTeams = useMemo(() => {
    let filtered = teamMetrics.filter(team =>
      team.team.toLowerCase().includes(searchTerm.toLowerCase())
    );

    filtered.sort((a, b) => {
      // Handle team name sorting (string)
      if (sortBy === 'team') {
        const comparison = a.team.localeCompare(b.team);
        return sortOrder === 'asc' ? comparison : -comparison;
      }

      // Handle numeric sorting
      const aValue = a[sortBy];
      const bValue = b[sortBy];
      const comparison = aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [teamMetrics, searchTerm, sortBy, sortOrder]);

  // Handle column sort
  const handleSort = (column: keyof TeamMetrics) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  // Get team work items
  const getTeamWorkItems = (teamName: string) => {
    const teamStories = stories.filter(s => s.assignmentGroup === teamName && ['Complete', 'Done', 'Completed', 'Closed'].includes(s.state));
    const teamDefects = defects.filter(d => d.assignmentGroup === teamName && ['Complete', 'Done', 'Completed', 'Closed', 'Resolved', 'Fixed'].includes(d.state));

    return { stories: teamStories, defects: teamDefects };
  };

  // Categorize stories
  const categorizeStories = (teamStories: Story[]) => {
    const features: Story[] = [];
    const enhancements: Story[] = [];
    const others: Story[] = [];

    teamStories.forEach(s => {
      const type = s.type.toLowerCase();
      const title = s.title.toLowerCase();

      if (type.includes('feature') || type.includes('new') || type === 'story' ||
        title.includes('new feature') || title.includes('implement') || title.includes('add ') || title.includes('create ')) {
        features.push(s);
      } else if (type.includes('enhancement') || type.includes('improvement') || type.includes('improve') ||
        type.includes('enhance') || type.includes('optimize') || type.includes('refactor') ||
        title.includes('improve') || title.includes('enhance') || title.includes('optimize')) {
        enhancements.push(s);
      } else {
        others.push(s);
      }
    });

    return { features, enhancements, others };
  };

  // Generate Performance Timeline data
  const generatePerformanceTimeline = (teamName: string) => {
    const teamStories = stories.filter(s => s.assignmentGroup === teamName);
    const teamDefects = defects.filter(d => d.assignmentGroup === teamName);

    const sprintData: Record<string, {
      sprint: string;
      sprintNumber: string;
      storyPoints: number;
      storiesCompleted: number;
      defectsFixed: number;
      totalWork: number;
    }> = {};

    // Aggregate stories by sprint
    teamStories.forEach(story => {
      const sprint = story.sprint || 'Unknown';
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

    // Aggregate defects by sprint
    teamDefects.forEach(defect => {
      const sprint = (defect as any).sprint || 'Unknown';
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

    // Convert to array and sort by sprint number
    const timelineData = Object.values(sprintData)
      .sort((a, b) => {
        const aNum = parseInt(a.sprintNumber) || 0;
        const bNum = parseInt(b.sprintNumber) || 0;
        return aNum - bNum;
      });

    return timelineData;
  };

  const extractSprintNumber = (sprint: string): string => {
    const match = sprint.match(/\d+/);
    return match ? match[0] : '0';
  };

  // Format work items summary
  const formatWorkItemsSummary = (text: string): string => {
    const lines = text.split('\n');
    let html = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (line.match(/^Key Features Delivered/)) {
        html += `<h3 class="text-base font-bold text-blue-600 mt-6 mb-3 first:mt-0">${line}</h3>`;
      }
      else if (line.match(/^Enhancements & Improvements/)) {
        html += `<h3 class="text-base font-bold text-purple-600 mt-6 mb-3">${line}</h3>`;
      }
      else if (line.match(/^Bug Fixes/)) {
        html += `<h3 class="text-base font-bold text-green-600 mt-6 mb-3">${line}</h3>`;
      }
      else if (line.match(/^•\s+\w/)) {
        html += `<div class="mt-4 mb-2"><span class="text-sm font-semibold text-gray-800">${line}</span></div>`;
      }
      else if (line.match(/^\s+-\s+/)) {
        const content = line.replace(/^\s+-\s+/, '');
        html += `<div class="ml-6 text-sm text-gray-700 leading-relaxed mb-1">• ${content}</div>`;
      }
      else if (line.match(/\[\.\.\. list ALL/)) {
        html += `<div class="ml-6 text-xs text-gray-500 italic mb-1">${line.trim()}</div>`;
      }
      else if (line.trim() === '') {
        // Skip empty lines
      }
      else if (line.trim()) {
        html += `<p class="text-sm text-gray-700 mb-2">${line}</p>`;
      }
    }

    return html;
  };

  // Enhanced markdown renderer
  const renderMarkdown = (markdown: string): string => {
    let html = markdown;

    // Headers with icons
    html = html.replace(/^## Team Achievements$/gm, '<h2 class="text-xl font-bold text-gray-900 mt-6 mb-4 pb-2 border-b-2 border-blue-200 flex items-center gap-2"><span class="text-blue-600">🎯</span>Team Achievements</h2>');
    html = html.replace(/^## Team Collaboration & Approach$/gm, '<h2 class="text-xl font-bold text-gray-900 mt-6 mb-4 pb-2 border-b-2 border-purple-200 flex items-center gap-2"><span class="text-purple-600">⭐</span>Team Collaboration & Approach</h2>');
    html = html.replace(/^## Impact & Business Value$/gm, '<h2 class="text-xl font-bold text-gray-900 mt-6 mb-4 pb-2 border-b-2 border-green-200 flex items-center gap-2"><span class="text-green-600">📊</span>Impact & Business Value</h2>');
    html = html.replace(/^## (.+)$/gm, '<h2 class="text-xl font-bold text-gray-900 mt-6 mb-4 pb-2 border-b-2 border-gray-200">$1</h2>');

    // Bold text
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-gray-900 bg-gray-100 px-1 rounded">$1</strong>');

    // Code text
    html = html.replace(/`(.+?)`/g, '<code class="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded text-sm font-mono">$1</code>');

    // Process lines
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

    return processed.join('\n');
  };

  // Generate team summary
  const generateTeamSummary = async (teamName: string) => {
    setLoadingSummary(teamName);

    try {
      const teamWorkItems = getTeamWorkItems(teamName);
      const stored = localStorage.getItem('app_settings');
      const settings = stored ? JSON.parse(stored) : {};

      const response = await fetch('/api/team-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team: teamName,
          stories: teamWorkItems.stories,
          defects: teamWorkItems.defects,
          azureOpenAIKey: settings.azureOpenAIKey,
          azureOpenAIEndpoint: settings.azureOpenAIEndpoint,
          azureOpenAIDeployment: settings.azureOpenAIDeployment,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API Error:', errorData);
        throw new Error(errorData.error || 'Failed to generate team summary');
      }

      const data = await response.json();

      const teamSummary = {
        team: teamName,
        summary: data.summary,
        workItemsSummary: data.workItemsSummary,
      };

      setTeamSummaries(prev => ({
        ...prev,
        [teamName]: teamSummary,
      }));

      // Save summaries to database
      try {
        await fetch('/api/ai-summaries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            teamName: teamName,
            summaryType: 'performance_review',
            summaryContent: data.summary,
          }),
        });

        await fetch('/api/ai-summaries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            teamName: teamName,
            summaryType: 'work_items',
            summaryContent: data.workItemsSummary,
          }),
        });

        console.log(`✓ Team summaries saved to database for ${teamName}`);
      } catch (dbError) {
        console.error('Error saving team summaries to database:', dbError);
      }
    } catch (error) {
      console.error('Error generating team summary:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate team summary';
      alert(`Failed to generate team summary: ${errorMessage}`);
    } finally {
      setLoadingSummary(null);
    }
  };

  // Open team modal
  const openTeamModal = (teamName: string) => {
    setSelectedTeam(teamName);
    setShowModal(true);
    setActiveTab('overview');
    setWorkItemsSubTab('summary');
  };

  // Close modal
  const closeModal = () => {
    setShowModal(false);
    setSelectedTeam(null);
  };

  // Copy all content
  const copyAllContent = async () => {
    if (!selectedTeam || !teamSummaries[selectedTeam]) return;

    const summary = teamSummaries[selectedTeam];
    const content = `${summary.summary}\n\n---\n\nWork Items Summary:\n${summary.workItemsSummary}`;

    try {
      await navigator.clipboard.writeText(content);
      alert('Content copied to clipboard!');
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  // Get selected team data
  const selectedTeamData = selectedTeam ? teamMetrics.find(t => t.team === selectedTeam) : null;
  const selectedTeamWorkItems = selectedTeam ? getTeamWorkItems(selectedTeam) : null;
  const selectedTeamCategories = selectedTeamWorkItems ? categorizeStories(selectedTeamWorkItems.stories) : null;
  const performanceTimeline = selectedTeam ? generatePerformanceTimeline(selectedTeam) : [];

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Team Performance</h1>
          <p className="text-gray-600">Comprehensive analysis of team achievements, collaboration, and delivery metrics</p>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Search teams..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <div className="mt-2 text-sm text-gray-600">
            Showing {filteredAndSortedTeams.length} of {teamMetrics.length} teams
          </div>
        </div>

        {/* Teams Grid */}
        <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th
                    onClick={() => handleSort('team')}
                    className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 whitespace-nowrap"
                  >
                    <div className="flex items-center gap-1">
                      Team Name
                      {sortBy === 'team' && (
                        <span className="text-blue-600">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('engineerCount')}
                    className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 whitespace-nowrap"
                  >
                    <div className="flex items-center justify-center gap-1">
                      Engineers
                      {sortBy === 'engineerCount' && (
                        <span className="text-blue-600">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('storiesCompleted')}
                    className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 whitespace-nowrap"
                  >
                    <div className="flex items-center justify-center gap-1">
                      Stories
                      {sortBy === 'storiesCompleted' && (
                        <span className="text-blue-600">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('storyPointsCompleted')}
                    className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 whitespace-nowrap"
                  >
                    <div className="flex items-center justify-center gap-1">
                      Story Points
                      {sortBy === 'storyPointsCompleted' && (
                        <span className="text-blue-600">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort('defectsFixed')}
                    className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 whitespace-nowrap"
                  >
                    <div className="flex items-center justify-center gap-1">
                      Defects Fixed
                      {sortBy === 'defectsFixed' && (
                        <span className="text-blue-600">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th
                    className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap"
                    title="Formula: (Defects Fixed ÷ Story Points) × 100&#10;&#10;Measures bugs per 100 story points.&#10;Lower is better:&#10;• < 20 = Excellent quality&#10;• 20-40 = Moderate quality&#10;• > 40 = Needs improvement"
                  >
                    Defect Density
                  </th>
                  <th
                    onClick={() => handleSort('avgContributionScore')}
                    className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 whitespace-nowrap"
                    title="Formula: Average weighted contribution per engineer&#10;&#10;Per Engineer Score = (Weighted Story Score + Weighted Defect Score)&#10;&#10;Weighted Story Score = Σ(Story Points × Type Weight)&#10;• Development: 1.2x&#10;• User Story: 1.0x&#10;• Task: 0.8x&#10;• Spike: 0.6x&#10;&#10;Weighted Defect Score = Σ(Defect Points × Severity Weight)&#10;• Sev1: 3x&#10;• Sev2: 2x&#10;• Sev3: 1x&#10;&#10;Team Score = Team Total ÷ Number of Engineers&#10;(Allows fair comparison between different team sizes)"
                  >
                    <div className="flex items-center justify-center gap-1">
                      Performance Score
                      {sortBy === 'avgContributionScore' && (
                        <span className="text-blue-600">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredAndSortedTeams.map((team) => {
                  const displayName = getTeamDisplayName(team.team);
                  const initials = displayName.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
                  // Defect Density: bugs per 100 story points (lower is better quality)
                  const defectDensity = team.storyPointsCompleted > 0
                    ? ((team.defectsFixed / team.storyPointsCompleted) * 100).toFixed(1)
                    : '0.0';

                  return (
                    <tr key={team.team} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-sm font-semibold text-blue-600">{initials}</span>
                          </div>
                          <div className="font-semibold text-gray-900">{displayName}</div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center">
                        <div className="text-sm text-gray-900">{team.engineerCount}</div>
                        <div className="text-xs text-gray-500">members</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center">
                        <div className="text-sm font-medium text-purple-600">{team.storiesCompleted}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center">
                        <div className="text-sm font-medium text-blue-600">{team.storyPointsCompleted}</div>
                        <div className="text-xs text-gray-500">{(team.storyPointsCompleted / team.engineerCount).toFixed(1)} per eng</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center">
                        <div className="text-sm font-medium text-green-600">{team.defectsFixed}</div>
                        <div className="text-xs text-gray-500">defects resolved</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center">
                        <div className={`text-sm font-medium ${parseFloat(defectDensity) < 20 ? 'text-green-600' :
                          parseFloat(defectDensity) < 40 ? 'text-yellow-600' :
                            'text-red-600'
                          }`}>
                          {defectDensity}
                        </div>
                        <div className="text-xs text-gray-500">bugs/100pts</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center">
                        <div className="text-lg font-bold text-blue-600">{team.avgContributionScore.toFixed(1)}</div>
                        <div className="text-xs text-gray-500">per engineer</div>
                        <div className="text-xs text-gray-400">{team.totalScore.toFixed(0)} total</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-center">
                        <button
                          onClick={() => openTeamModal(team.team)}
                          className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                        >
                          View Details →
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Team Modal */}
        {showModal && selectedTeam && selectedTeamData && selectedTeamWorkItems && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] flex flex-col">
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 rounded-t-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold">{getTeamDisplayName(selectedTeam)}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={copyAllContent}
                      className="px-4 py-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg font-medium text-sm transition-colors flex items-center gap-2"
                    >
                      📋 Copy All
                    </button>
                    <button
                      onClick={() => generateTeamSummary(selectedTeam)}
                      disabled={loadingSummary === selectedTeam}
                      className="px-4 py-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {loadingSummary === selectedTeam ? '⏳ Generating...' : '🔄 Regenerate'}
                    </button>
                    <button
                      onClick={closeModal}
                      className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                    >
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              {/* Modal Tabs */}
              <div className="border-b border-gray-200 px-6">
                <nav className="-mb-px flex space-x-8">
                  <button
                    onClick={() => setActiveTab('overview')}
                    className={`${activeTab === 'overview'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
                  >
                    📊 Overview
                  </button>
                  <button
                    onClick={() => setActiveTab('stories')}
                    className={`${activeTab === 'stories'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
                  >
                    📝 Stories
                  </button>
                </nav>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Performance Timeline */}
                    <div className="bg-white rounded-xl border border-gray-200 p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                          📈 Performance Timeline
                        </h3>
                        <div className="flex items-center gap-4 text-sm">
                          <span className="text-gray-700">👥 {selectedTeamData.engineerCount} Engineers</span>
                          <span className="text-gray-700">📊 {selectedTeamData.storiesCompleted} Stories</span>
                          <span className="text-gray-700">📈 {selectedTeamData.storyPointsCompleted} Story Points</span>
                          <span className="text-gray-700">⭐ {selectedTeamData.totalScore.toFixed(0)} Score</span>
                        </div>
                      </div>
                      {performanceTimeline.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                          <LineChart data={performanceTimeline}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis
                              dataKey="sprintNumber"
                              label={{ value: 'Sprint', position: 'insideBottom', offset: -5 }}
                            />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Line
                              type="monotone"
                              dataKey="storyPoints"
                              stroke="#3b82f6"
                              strokeWidth={2}
                              name="Story Points"
                              dot={{ r: 4 }}
                            />
                            <Line
                              type="monotone"
                              dataKey="storiesCompleted"
                              stroke="#8b5cf6"
                              strokeWidth={2}
                              name="Stories Completed"
                              dot={{ r: 4 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          No performance data available
                        </div>
                      )}
                    </div>

                    {/* AI-Powered Team Summary */}
                    <div className="bg-white rounded-xl border border-gray-200 p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                          🤖 AI-Powered Team Summary
                        </h3>
                        <button
                          onClick={() => generateTeamSummary(selectedTeam)}
                          disabled={loadingSummary === selectedTeam}
                          className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                          title={loadingSummary === selectedTeam ? 'Generating...' : teamSummaries[selectedTeam] ? 'Regenerate Summary' : 'Generate Summary'}
                        >
                          {loadingSummary === selectedTeam ? (
                            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                          ) : (
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                          )}
                        </button>
                      </div>

                      {teamSummaries[selectedTeam] ? (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                          <div className="p-6">
                            <div className="prose prose-sm max-w-none">
                              <div
                                className="markdown-content"
                                dangerouslySetInnerHTML={{ __html: renderMarkdown(teamSummaries[selectedTeam].summary) }}
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <div className="text-4xl mb-2">🤖</div>
                          <p className="text-sm">Click "Generate Summary" to create an AI-powered team analysis</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'stories' && (
                  <div className="space-y-6">
                    {/* Work Items Sub-tabs */}
                    <div className="border-b border-gray-200">
                      <nav className="-mb-px flex space-x-8">
                        <button
                          onClick={() => setWorkItemsSubTab('summary')}
                          className={`${workItemsSubTab === 'summary'
                            ? 'border-blue-500 text-blue-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            } whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
                        >
                          📊 Summary
                        </button>
                        <button
                          onClick={() => setWorkItemsSubTab('features')}
                          className={`${workItemsSubTab === 'features'
                            ? 'border-blue-500 text-blue-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            } whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
                        >
                          ✨ Features ({selectedTeamCategories?.features.length || 0})
                        </button>
                        <button
                          onClick={() => setWorkItemsSubTab('enhancements')}
                          className={`${workItemsSubTab === 'enhancements'
                            ? 'border-blue-500 text-blue-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            } whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
                        >
                          🔧 Enhancements ({selectedTeamCategories?.enhancements.length || 0})
                        </button>
                        <button
                          onClick={() => setWorkItemsSubTab('defects')}
                          className={`${workItemsSubTab === 'defects'
                            ? 'border-blue-500 text-blue-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            } whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
                        >
                          🐛 Defects ({selectedTeamWorkItems.defects.length})
                        </button>
                      </nav>
                    </div>

                    {/* Work Items Content */}
                    {workItemsSubTab === 'summary' && (
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-bold text-gray-900">Work Items Breakdown</h3>
                          <button
                            onClick={() => generateTeamSummary(selectedTeam)}
                            disabled={loadingSummary === selectedTeam}
                            className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                            title={loadingSummary === selectedTeam ? 'Generating...' : teamSummaries[selectedTeam] ? 'Regenerate Summary' : 'Generate Summary'}
                          >
                            {loadingSummary === selectedTeam ? (
                              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                            ) : (
                              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                            )}
                          </button>
                        </div>

                        {teamSummaries[selectedTeam] ? (
                          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-6">
                              <div className="work-items-summary">
                                <div
                                  dangerouslySetInnerHTML={{ __html: formatWorkItemsSummary(teamSummaries[selectedTeam].workItemsSummary) }}
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-12 text-gray-500">
                            <div className="text-4xl mb-2">📝</div>
                            <p className="text-sm">Generate summary to see detailed work items breakdown</p>
                          </div>
                        )}
                      </div>
                    )}

                    {workItemsSubTab === 'features' && selectedTeamCategories && (
                      <div className="space-y-2">
                        {selectedTeamCategories.features.map((story) => (
                          <div key={story.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="font-medium text-gray-900">{story.title}</div>
                                <div className="text-sm text-gray-500 mt-1">
                                  {story.epic} • {story.sprint} • {story.storyPoints} points
                                </div>
                              </div>
                              <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                                {story.state}
                              </span>
                            </div>
                          </div>
                        ))}
                        {selectedTeamCategories.features.length === 0 && (
                          <div className="text-center py-8 text-gray-500">No features found</div>
                        )}
                      </div>
                    )}

                    {workItemsSubTab === 'enhancements' && selectedTeamCategories && (
                      <div className="space-y-2">
                        {selectedTeamCategories.enhancements.map((story) => (
                          <div key={story.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="font-medium text-gray-900">{story.title}</div>
                                <div className="text-sm text-gray-500 mt-1">
                                  {story.epic} • {story.sprint} • {story.storyPoints} points
                                </div>
                              </div>
                              <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full">
                                {story.state}
                              </span>
                            </div>
                          </div>
                        ))}
                        {selectedTeamCategories.enhancements.length === 0 && (
                          <div className="text-center py-8 text-gray-500">No enhancements found</div>
                        )}
                      </div>
                    )}

                    {workItemsSubTab === 'defects' && (
                      <div className="space-y-2">
                        {selectedTeamWorkItems.defects.map((defect) => (
                          <div key={defect.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="font-medium text-gray-900">{defect.title}</div>
                                <div className="text-sm text-gray-500 mt-1">
                                  {defect.severity} • {defect.priority} • {defect.classification}
                                </div>
                              </div>
                              <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                                {defect.state}
                              </span>
                            </div>
                          </div>
                        ))}
                        {selectedTeamWorkItems.defects.length === 0 && (
                          <div className="text-center py-8 text-gray-500">No defects found</div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="border-t border-gray-200 px-6 py-4 bg-gray-50">
                <div className="flex items-center justify-end gap-3">
                  <button
                    onClick={closeModal}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium text-sm transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
