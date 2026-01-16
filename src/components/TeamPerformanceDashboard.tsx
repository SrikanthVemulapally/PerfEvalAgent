import { useState, useMemo } from 'react';
import { Story, Defect, TeamMetrics } from '../types';

interface TeamPerformanceDashboardProps {
  teamMetrics: TeamMetrics[];
  stories: Story[];
  defects: Defect[];
}

interface TeamSummary {
  team: string;
  summary: string;
  workItemsSummary: string;
}

export default function TeamPerformanceDashboard({
  teamMetrics,
  stories,
  defects,
}: TeamPerformanceDashboardProps) {
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'stories'>('overview');
  const [teamSummaries, setTeamSummaries] = useState<Record<string, TeamSummary>>({});
  const [loadingSummary, setLoadingSummary] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'name' | 'stories' | 'defects' | 'score'>('score');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchTerm, setSearchTerm] = useState('');

  // Sort teams
  const sortedTeams = useMemo(() => {
    const sorted = [...teamMetrics].sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'name':
          comparison = a.team.localeCompare(b.team);
          break;
        case 'stories':
          comparison = a.storiesCompleted - b.storiesCompleted;
          break;
        case 'defects':
          comparison = a.defectsFixed - b.defectsFixed;
          break;
        case 'score':
          comparison = a.totalScore - b.totalScore;
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    return sorted;
  }, [teamMetrics, sortBy, sortOrder]);

  // Get team stories and defects
  const getTeamWorkItems = (teamName: string) => {
    const teamStories = stories.filter(s => s.assignmentGroup === teamName);
    const teamDefects = defects.filter(d => d.assignmentGroup === teamName);
    return { stories: teamStories, defects: teamDefects };
  };

  // Categorize stories by type
  const categorizeStories = (teamStories: Story[]) => {
    const features = teamStories.filter(s => 
      s.type.toLowerCase().includes('feature') || 
      s.type.toLowerCase().includes('story')
    );
    const enhancements = teamStories.filter(s => 
      s.type.toLowerCase().includes('enhancement') || 
      s.type.toLowerCase().includes('improvement')
    );
    const others = teamStories.filter(s => 
      !features.includes(s) && !enhancements.includes(s)
    );
    return { features, enhancements, others };
  };

  // Generate team summary
  const generateTeamSummary = async (teamName: string) => {
    setLoadingSummary(teamName);
    try {
      const { stories: teamStories, defects: teamDefects } = getTeamWorkItems(teamName);
      
      const stored = localStorage.getItem('app_settings');
      const settings = stored ? JSON.parse(stored) : {};

      const response = await fetch('/api/team-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team: teamName,
          stories: teamStories.map(s => ({
            id: s.id,
            title: s.title,
            type: s.type,
            epic: s.epic,
            storyPoints: s.storyPoints,
            state: s.state,
          })),
          defects: teamDefects.map(d => ({
            id: d.id,
            title: d.title,
            priority: d.priority,
            severity: d.severity,
            state: d.state,
          })),
          azureOpenAIKey: settings.azureOpenAIKey,
          azureOpenAIEndpoint: settings.azureOpenAIEndpoint,
          azureOpenAIDeployment: settings.azureOpenAIDeployment,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate team summary');
      }

      const data = await response.json();
      setTeamSummaries(prev => ({
        ...prev,
        [teamName]: {
          team: teamName,
          summary: data.summary,
          workItemsSummary: data.workItemsSummary,
        },
      }));
    } catch (error) {
      console.error('Error generating team summary:', error);
      alert('Failed to generate team summary. Please check your Azure OpenAI settings.');
    } finally {
      setLoadingSummary(null);
    }
  };

  // Get color for team card
  const getTeamColor = (index: number) => {
    const colors = [
      'from-blue-500 to-blue-600',
      'from-green-500 to-green-600',
      'from-purple-500 to-purple-600',
      'from-orange-500 to-orange-600',
      'from-pink-500 to-pink-600',
      'from-indigo-500 to-indigo-600',
      'from-teal-500 to-teal-600',
      'from-red-500 to-red-600',
    ];
    return colors[index % colors.length];
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Team Performance
          </h1>
          <p className="text-gray-600">
            Comprehensive analysis of team achievements, collaboration, and delivery metrics
          </p>
        </div>

        {/* View Toggle */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <button
                onClick={() => setActiveView('overview')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  activeView === 'overview'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                📊 Overview
              </button>
              <button
                onClick={() => setActiveView('summary')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  activeView === 'summary'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                📝 AI Summaries
              </button>
            </div>

            {/* Sort Controls */}
            {activeView === 'overview' && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="score">Performance Score</option>
                  <option value="stories">Stories Completed</option>
                  <option value="defects">Defects Fixed</option>
                  <option value="name">Team Name</option>
                </select>
                <button
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  {sortOrder === 'asc' ? '↑' : '↓'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Overview View */}
        {activeView === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedTeams.map((team, index) => {
              const { stories: teamStories, defects: teamDefects } = getTeamWorkItems(team.team);
              const { features, enhancements } = categorizeStories(teamStories);

              return (
                <div
                  key={team.team}
                  className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-xl transition-shadow cursor-pointer"
                  onClick={() => setSelectedTeam(team.team)}
                >
                  {/* Team Header */}
                  <div className={`bg-gradient-to-r ${getTeamColor(index)} p-6 text-white`}>
                    <h3 className="text-xl font-bold mb-2">{team.team}</h3>
                    <div className="flex items-center gap-2 text-sm opacity-90">
                      <span>👥 {team.engineerCount} Engineers</span>
                    </div>
                  </div>

                  {/* Metrics Grid */}
                  <div className="p-6 space-y-4">
                    {/* Performance Score */}
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4">
                      <div className="text-sm text-gray-600 mb-1">Performance Score</div>
                      <div className="text-3xl font-bold text-blue-600">
                        {team.totalScore.toFixed(0)}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Avg: {team.avgContributionScore.toFixed(1)} per engineer
                      </div>
                    </div>

                    {/* Work Completed */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-green-50 rounded-lg p-3">
                        <div className="text-xs text-gray-600 mb-1">Stories</div>
                        <div className="text-2xl font-bold text-green-600">
                          {team.storiesCompleted}
                        </div>
                        <div className="text-xs text-gray-500">
                          {team.storyPointsCompleted} pts
                        </div>
                      </div>
                      <div className="bg-red-50 rounded-lg p-3">
                        <div className="text-xs text-gray-600 mb-1">Defects</div>
                        <div className="text-2xl font-bold text-red-600">
                          {team.defectsFixed}
                        </div>
                        <div className="text-xs text-gray-500">Fixed</div>
                      </div>
                    </div>

                    {/* Work Distribution */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">✨ Features</span>
                        <span className="font-semibold">{features.length}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">🔧 Enhancements</span>
                        <span className="font-semibold">{enhancements.length}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">🐛 Bug Fixes</span>
                        <span className="font-semibold">{teamDefects.length}</span>
                      </div>
                    </div>

                    {/* View Details Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTeam(team.team);
                        setActiveView('summary');
                      }}
                      className="w-full mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                    >
                      View AI Summary →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* AI Summaries View */}
        {activeView === 'summary' && (
          <div className="space-y-6">
            {/* Team Selector */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Team
              </label>
              <select
                value={selectedTeam || ''}
                onChange={(e) => setSelectedTeam(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Choose a team...</option>
                {sortedTeams.map((team) => (
                  <option key={team.team} value={team.team}>
                    {team.team} ({team.engineerCount} engineers, {team.storiesCompleted} stories)
                  </option>
                ))}
              </select>
            </div>

            {/* Team Summary Display */}
            {selectedTeam && (
              <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
                {/* Team Header */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">{selectedTeam}</h2>
                      <div className="flex items-center gap-4 text-sm opacity-90">
                        {(() => {
                          const team = teamMetrics.find(t => t.team === selectedTeam);
                          return team ? (
                            <>
                              <span>👥 {team.engineerCount} Engineers</span>
                              <span>📊 {team.storiesCompleted} Stories</span>
                              <span>🐛 {team.defectsFixed} Defects Fixed</span>
                              <span>⭐ {team.totalScore.toFixed(0)} Score</span>
                            </>
                          ) : null;
                        })()}
                      </div>
                    </div>
                    <button
                      onClick={() => generateTeamSummary(selectedTeam)}
                      disabled={loadingSummary === selectedTeam}
                      className="px-4 py-2 bg-white text-blue-600 rounded-lg hover:bg-blue-50 transition-colors font-medium disabled:opacity-50"
                    >
                      {loadingSummary === selectedTeam ? (
                        <span className="flex items-center gap-2">
                          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Generating...
                        </span>
                      ) : teamSummaries[selectedTeam] ? (
                        '🔄 Regenerate'
                      ) : (
                        '✨ Generate AI Summary'
                      )}
                    </button>
                  </div>
                </div>

                {/* Summary Content */}
                <div className="p-6">
                  {teamSummaries[selectedTeam] ? (
                    <div className="space-y-6">
                      {/* Performance Summary */}
                      <div>
                        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                          <span>📊</span>
                          Team Performance Summary
                        </h3>
                        <div className="prose max-w-none">
                          <div
                            className="text-gray-700 whitespace-pre-wrap"
                            dangerouslySetInnerHTML={{
                              __html: teamSummaries[selectedTeam].summary
                                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                                .replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold mt-6 mb-3">$1</h2>')
                                .replace(/^### (.*$)/gim, '<h3 class="text-lg font-semibold mt-4 mb-2">$1</h3>')
                                .replace(/^- (.*$)/gim, '<li class="ml-4">$1</li>')
                            }}
                          />
                        </div>
                      </div>

                      {/* Work Items Summary */}
                      <div className="border-t pt-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                          <span>📝</span>
                          Work Items Breakdown
                        </h3>
                        <div className="bg-gray-50 rounded-lg p-6">
                          <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans">
                            {teamSummaries[selectedTeam].workItemsSummary}
                          </pre>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <div className="text-6xl mb-4">🤖</div>
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">
                        Generate AI-Powered Team Summary
                      </h3>
                      <p className="text-gray-600 mb-6">
                        Click the "Generate AI Summary" button above to create a comprehensive
                        analysis of this team's performance, achievements, and impact.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
