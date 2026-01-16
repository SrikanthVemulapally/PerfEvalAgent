import { useState, useEffect } from 'react';
import { Story, Defect, ReleaseSummary, Filters } from '../types';

interface ReleaseSummaryPanelProps {
  availableTargetVersions: string[];
  stories: Story[];
  defects: Defect[];
  summary: ReleaseSummary | null;
  onSummaryGenerated: (summary: ReleaseSummary | null) => void;
  globalFilters: Filters;
}

// Backend API endpoints - no more localStorage

export default function ReleaseSummaryPanel({
  availableTargetVersions,
  stories,
  defects,
  summary,
  onSummaryGenerated,
  globalFilters,
}: ReleaseSummaryPanelProps) {
  const [activeTab, setActiveTab] = useState<'release' | 'reflection'>('release');
  
  // Derive selectedVersions and selectedTeams from globalFilters
  const selectedVersions = globalFilters.targetVersion.length > 0 ? globalFilters.targetVersion : ['all'];
  const selectedTeams = globalFilters.assignmentGroup.length > 0 ? globalFilters.assignmentGroup : ['all'];
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedSummaries, setSavedSummaries] = useState<Record<string, ReleaseSummary>>({});
  const [yearReflection, setYearReflection] = useState<string | null>(null);
  const [reflectionLoading, setReflectionLoading] = useState(false);
  const [savedReflections, setSavedReflections] = useState<Record<string, string>>({});
  const [reflectionCopied, setReflectionCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'combined' | 'release-wise'>('combined');

  // Load saved summaries from backend on mount
  useEffect(() => {
    const loadSummaries = async () => {
      try {
        const response = await fetch('/api/saved-summaries/combined');
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.summaries) {
            setSavedSummaries(data.summaries);
          }
        }
      } catch (error) {
        console.error('Failed to load saved summaries from backend:', error);
      }
    };
    loadSummaries();
  }, []);

  // Load saved reflections from backend on mount
  useEffect(() => {
    const loadReflections = async () => {
      try {
        const response = await fetch('/api/saved-summaries/reflection');
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.summaries) {
            setSavedReflections(data.summaries);
          }
        }
      } catch (error) {
        console.error('Failed to load saved reflections from backend:', error);
      }
    };
    loadReflections();
  }, []);

  // Create unique key for versions + teams combination
  const getSummaryKey = (versions: string[], teams: string[]) => {
    const versionKey = versions.includes('all') || versions.length === 0 ? 'all' : versions.sort().join('_');
    const teamKey = teams.includes('all') || teams.length === 0 ? 'all' : teams.sort().join('_');
    return `${versionKey}__${teamKey}`;
  };

  // Load saved summary when versions or teams are selected
  useEffect(() => {
    const key = getSummaryKey(selectedVersions, selectedTeams);
    if (savedSummaries[key]) {
      onSummaryGenerated(savedSummaries[key]);
    } else {
      // Clear summary if no saved summary exists for this combination
      onSummaryGenerated(null);
    }
  }, [selectedVersions, selectedTeams, savedSummaries, onSummaryGenerated]);

  // Load saved reflection when versions or teams are selected
  useEffect(() => {
    const key = getSummaryKey(selectedVersions, selectedTeams);
    if (savedReflections[key]) {
      setYearReflection(savedReflections[key]);
    } else {
      // Clear reflection if no saved reflection exists for this combination
      setYearReflection(null);
    }
  }, [selectedVersions, selectedTeams, savedReflections]);

  // Save summary to localStorage
  const saveSummary = async (summaryData: ReleaseSummary, versions: string[], teams: string[]) => {
    const key = getSummaryKey(versions, teams);
    const updated = {
      ...savedSummaries,
      [key]: summaryData,
    };
    setSavedSummaries(updated);
    
    // Save to backend
    try {
      await fetch('/api/saved-summaries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summaryKey: key,
          summaryType: 'combined',
          summaryData: summaryData
        })
      });
    } catch (error) {
      console.error('Failed to save summary to backend:', error);
    }
  };

  // Save reflection to backend
  const saveReflection = async (reflectionData: string, versions: string[], teams: string[]) => {
    const key = getSummaryKey(versions, teams);
    const updated = {
      ...savedReflections,
      [key]: reflectionData,
    };
    setSavedReflections(updated);
    
    // Save to backend
    try {
      await fetch('/api/saved-summaries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summaryKey: key,
          summaryType: 'reflection',
          summaryData: reflectionData
        })
      });
    } catch (error) {
      console.error('Failed to save reflection to backend:', error);
    }
  };

  const copyToClipboard = async () => {
    if (!summary) return;

    try {
      const isAllReleasesSummary = summary.targetVersion === 'All Releases';
      const singleSelectedTeam = !selectedTeams.includes('all') && selectedTeams.length === 1
        ? selectedTeams[0]
        : null;

      // Group epics by assignment group
      const groupedByTeam = summary.epicSummaries.reduce((acc, epicSummary) => {
        let team = epicSummary.assignmentGroup || 'Unassigned';

        // When summarizing all releases, try to merge Unassigned epics
        // into an existing team that already owns the same epic name.
        if (isAllReleasesSummary && team === 'Unassigned') {
          if (singleSelectedTeam) {
            team = singleSelectedTeam;
          } else {
            const owningEpic = summary.epicSummaries.find(
              e => e.epic === epicSummary.epic && e.assignmentGroup && e.assignmentGroup !== 'Unassigned'
            );
            if (owningEpic && owningEpic.assignmentGroup) {
              team = owningEpic.assignmentGroup;
            }
          }
        }

        if (!acc[team]) {
          acc[team] = [];
        }
        acc[team].push(epicSummary);
        return acc;
      }, {} as Record<string, typeof summary.epicSummaries>);

      // Define colors for teams
      const teamColorMap: Record<string, string> = {};
      const colors = ['#3b82f6', '#10b981', '#8b5cf6', '#f97316', '#ec4899', '#6366f1', '#14b8a6', '#ef4444'];
      Object.keys(groupedByTeam).forEach((team, index) => {
        teamColorMap[team] = colors[index % colors.length];
      });

      // Generate HTML content
      let htmlContent = `<div style="font-family: Arial, sans-serif;">`;
      htmlContent += `<h2 style="color: #1f2937; margin-bottom: 16px;">Release: ${summary.targetVersion}</h2>`;

      Object.entries(groupedByTeam).forEach(([team, epics]) => {
        const teamColor = teamColorMap[team];
        htmlContent += `<div style="margin-bottom: 32px;">`;
        htmlContent += `<div style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 2px solid ${teamColor};">`;
        htmlContent += `<div style="width: 12px; height: 12px; border-radius: 50%; background-color: ${teamColor};"></div>`;
        htmlContent += `<h3 style="color: #111827; font-size: 18px; font-weight: 700; margin: 0;">${team}</h3>`;
        htmlContent += `</div>`;

        epics.forEach((epicSummary) => {
          htmlContent += `<div style="margin-bottom: 24px; margin-left: 16px; border-left: 4px solid ${teamColor}; padding-left: 16px;">`;
          htmlContent += `<h4 style="color: #374151; font-size: 14px; font-weight: 600; margin-bottom: 12px;">${epicSummary.epic}</h4>`;

        if (epicSummary.features.length > 0) {
          htmlContent += `<div style="margin-bottom: 12px;">`;
          htmlContent += `<p style="color: #4b5563; font-size: 12px; font-weight: 600; text-transform: uppercase; margin-bottom: 8px;">FEATURES</p>`;
          htmlContent += `<ul style="margin-left: 20px; color: #374151;">`;
          epicSummary.features.forEach((feature) => {
            htmlContent += `<li style="margin-bottom: 4px;">${feature}</li>`;
          });
          htmlContent += `</ul></div>`;
        }

        if (epicSummary.enhancements.length > 0) {
          htmlContent += `<div style="margin-bottom: 12px;">`;
          htmlContent += `<p style="color: #4b5563; font-size: 12px; font-weight: 600; text-transform: uppercase; margin-bottom: 8px;">ENHANCEMENTS</p>`;
          htmlContent += `<ul style="margin-left: 20px; color: #374151;">`;
          epicSummary.enhancements.forEach((enhancement) => {
            htmlContent += `<li style="margin-bottom: 4px;">${enhancement}</li>`;
          });
          htmlContent += `</ul></div>`;
        }

        if (epicSummary.bugFixThemes.length > 0) {
          htmlContent += `<div style="margin-bottom: 12px;">`;
          htmlContent += `<p style="color: #4b5563; font-size: 12px; font-weight: 600; text-transform: uppercase; margin-bottom: 8px;">BUG FIX THEMES</p>`;
          htmlContent += `<ul style="margin-left: 20px; color: #374151;">`;
          epicSummary.bugFixThemes.forEach((bugFix) => {
            htmlContent += `<li style="margin-bottom: 4px;">${bugFix}</li>`;
          });
          htmlContent += `</ul></div>`;
        }

          htmlContent += `</div>`;
        });

        htmlContent += `</div>`;
      });

      htmlContent += `</div>`;

      // Generate plain text fallback with team grouping
      let plainText = `Release: ${summary.targetVersion}\n\n`;
      Object.entries(groupedByTeam).forEach(([team, epics]) => {
        plainText += `${team}\n${'='.repeat(team.length)}\n\n`;
        epics.forEach((epicSummary) => {
          plainText += `${epicSummary.epic}\n\n`;
          if (epicSummary.features.length > 0) {
            plainText += `FEATURES\n`;
            epicSummary.features.forEach((feature) => {
              plainText += `• ${feature}\n`;
            });
            plainText += `\n`;
          }
          if (epicSummary.enhancements.length > 0) {
            plainText += `ENHANCEMENTS\n`;
            epicSummary.enhancements.forEach((enhancement) => {
              plainText += `• ${enhancement}\n`;
            });
            plainText += `\n`;
          }
          if (epicSummary.bugFixThemes.length > 0) {
            plainText += `BUG FIX THEMES\n`;
            epicSummary.bugFixThemes.forEach((bugFix) => {
              plainText += `• ${bugFix}\n`;
            });
            plainText += `\n`;
          }
        });
        plainText += `\n`;
      });

      // Copy both HTML and plain text to clipboard
      const clipboardItem = new ClipboardItem({
        'text/html': new Blob([htmlContent], { type: 'text/html' }),
        'text/plain': new Blob([plainText], { type: 'text/plain' })
      });

      await navigator.clipboard.write([clipboardItem]);
      
      // Show success feedback (you could add a toast notification here)
      alert('Release summary copied to clipboard! You can now paste it into Word, Outlook, or any rich text editor.');
    } catch (err) {
      console.error('Failed to copy:', err);
      alert('Failed to copy to clipboard. Please try again.');
    }
  };

  const handleGenerateReflection = async () => {
    setReflectionLoading(true);
    setError(null);

    try {
      // Filter stories by versions and teams
      let filteredStories = [...stories];
      
      // Filter by versions if not "all"
      if (!selectedVersions.includes('all') && selectedVersions.length > 0) {
        filteredStories = filteredStories.filter(s => selectedVersions.includes(s.targetVersion));
      }
      
      // Filter by teams if not "all"
      if (!selectedTeams.includes('all') && selectedTeams.length > 0) {
        filteredStories = filteredStories.filter(s => selectedTeams.includes(s.assignmentGroup));
      }
      
      if (filteredStories.length === 0) {
        const versionText = selectedVersions.includes('all') || selectedVersions.length === 0 ? 'all releases' : selectedVersions.join(', ');
        const teamText = selectedTeams.includes('all') || selectedTeams.length === 0 ? 'all teams' : selectedTeams.join(', ');
        setError(`No stories found for ${versionText} and ${teamText}`);
        setReflectionLoading(false);
        return;
      }

      // Load Azure OpenAI settings from localStorage
      const stored = localStorage.getItem('app_settings');
      const settings = stored ? JSON.parse(stored) : {};

      const response = await fetch('/api/year-reflection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          stories: filteredStories.map(s => ({
            id: s.id,
            epic: s.epic,
            type: s.type,
            title: s.title,
            description: s.title,
            assignmentGroup: s.assignmentGroup,
            targetVersion: s.targetVersion,
          })),
          azureOpenAIKey: settings.azureOpenAIKey,
          azureOpenAIEndpoint: settings.azureOpenAIEndpoint,
          azureOpenAIDeployment: settings.azureOpenAIDeployment,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate reflection');
      }

      const data = await response.json();
      setYearReflection(data.reflection);
      saveReflection(data.reflection, selectedVersions, selectedTeams);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate reflection');
    } finally {
      setReflectionLoading(false);
    }
  };

  // High-level summary functionality removed

  // High-level summary generation removed

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);

    try {
      // Filter stories and defects by versions and teams
      let filteredStories = [...stories];
      let filteredDefects = [...defects];
      
      // Filter by versions if not "all"
      if (!selectedVersions.includes('all') && selectedVersions.length > 0) {
        filteredStories = filteredStories.filter(s => selectedVersions.includes(s.targetVersion));
        filteredDefects = filteredDefects.filter(d => selectedVersions.includes(d.targetVersion));
      }
      
      // Filter by teams if not "all"
      if (!selectedTeams.includes('all') && selectedTeams.length > 0) {
        filteredStories = filteredStories.filter(s => selectedTeams.includes(s.assignmentGroup));
        filteredDefects = filteredDefects.filter(d => selectedTeams.includes(d.assignmentGroup));
      }
      
      if (filteredStories.length === 0 && filteredDefects.length === 0) {
        const versionText = selectedVersions.includes('all') || selectedVersions.length === 0 ? 'all releases' : selectedVersions.join(', ');
        const teamText = selectedTeams.includes('all') || selectedTeams.length === 0 ? 'all teams' : selectedTeams.join(', ');
        setError(`No stories or defects found for ${versionText} and ${teamText}`);
        setLoading(false);
        return;
      }

      // Load Azure OpenAI settings from localStorage (UI settings only)
      const stored = localStorage.getItem('app_settings');
      const settings = stored ? JSON.parse(stored) : {};

      // Determine the display name for the summary
      const isAllVersions = selectedVersions.includes('all') || selectedVersions.length === 0;
      const isAllTeamsSelected = selectedTeams.includes('all') || selectedTeams.length === 0;
      
      let targetVersionDisplay = '';
      if (isAllVersions) {
        targetVersionDisplay = 'All Releases';
      } else if (selectedVersions.length === 1) {
        targetVersionDisplay = selectedVersions[0];
      } else {
        targetVersionDisplay = `${selectedVersions.length} Releases`;
      }

      const response = await fetch('/api/release-summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetVersion: targetVersionDisplay,
          targetVersions: isAllVersions ? undefined : selectedVersions,
          teams: isAllTeamsSelected ? undefined : selectedTeams,
          isAllReleases: isAllVersions,
          isAllTeams: isAllTeamsSelected,
          stories: [
            ...filteredStories.map(s => ({
              id: s.id,
              epic: s.epic,
              type: s.type,
              title: s.title,
              description: s.title,
              assignmentGroup: s.assignmentGroup,
              targetVersion: s.targetVersion,
            })),
            ...filteredDefects.map(d => ({
              id: d.id,
              epic: 'Bug Fixes', // Group all defects under Bug Fixes epic
              type: 'Defect',
              title: d.title,
              description: d.title,
              assignmentGroup: d.assignmentGroup,
              targetVersion: d.targetVersion,
            }))
          ],
          azureOpenAIKey: settings.azureOpenAIKey,
          azureOpenAIEndpoint: settings.azureOpenAIEndpoint,
          azureOpenAIDeployment: settings.azureOpenAIDeployment,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate summary');
      }

      const summaryData = await response.json();
      saveSummary(summaryData, selectedVersions, selectedTeams);
      onSummaryGenerated(summaryData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate summary');
    } finally {
      setLoading(false);
    }
  };

  if (availableTargetVersions.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200">
      {/* Tabs */}
      <div className="border-b border-gray-200 px-8 pt-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('release')}
            className={`${
              activeTab === 'release'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
          >
            📊 Release Summary
          </button>
          <button
            onClick={() => setActiveTab('reflection')}
            className={`${
              activeTab === 'reflection'
                ? 'border-purple-500 text-purple-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
          >
            ✨ Year Reflection
          </button>
        </nav>
      </div>

      <div className="p-8 space-y-4">
        {/* Controls - Use global sidebar filters for team and release selection */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            <span className="font-medium">Filtered by:</span>
            {' '}
            <span className="text-blue-600">
              {selectedTeams.includes('all') ? 'All Teams' : `${selectedTeams.length} Team(s)`}
            </span>
            {' • '}
            <span className="text-purple-600">
              {selectedVersions.includes('all') ? 'All Releases' : `${selectedVersions.length} Release(s)`}
            </span>
            <span className="ml-2 text-xs text-gray-500">(Use sidebar filters to change selection)</span>
          </div>
          
          <div className="flex items-center gap-2">
            {activeTab === 'release' && (
              <>
                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium text-sm whitespace-nowrap"
                >
                  {loading ? 'Generating...' : (savedSummaries[getSummaryKey(selectedVersions, selectedTeams)] ? '🔄 Regenerate' : '✨ Generate Summary')}
                </button>
                {savedSummaries[getSummaryKey(selectedVersions, selectedTeams)] && (
                  <span className="text-xs text-green-600 flex items-center gap-1 px-2 py-2">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Saved
                  </span>
                )}
              </>
            )}
            {activeTab === 'reflection' && (
              <>
                <button
                  onClick={handleGenerateReflection}
                  disabled={reflectionLoading}
                  className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium text-sm whitespace-nowrap"
                >
                  {reflectionLoading ? 'Generating...' : (savedReflections[getSummaryKey(selectedVersions, selectedTeams)] ? '🔄 Regenerate' : '✨ Generate Reflection')}
                </button>
                {savedReflections[getSummaryKey(selectedVersions, selectedTeams)] && (
                  <span className="text-xs text-green-600 flex items-center gap-1 px-2 py-2">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    Saved
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Saved Summary Indicator - Show when displaying a saved summary */}
        {activeTab === 'release' && savedSummaries[getSummaryKey(selectedVersions, selectedTeams)] && summary && (
          <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-r-lg">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-green-800">
                  ✅ Showing saved summary for this selection
                </p>
                <p className="text-xs text-green-700 mt-1">
                  This summary was previously generated and saved. Click "🔄 Regenerate" above to create a new version.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Saved Reflection Indicator */}
        {activeTab === 'reflection' && savedReflections[getSummaryKey(selectedVersions, selectedTeams)] && yearReflection && (
          <div className="bg-purple-50 border-l-4 border-purple-500 p-4 rounded-r-lg">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-purple-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-purple-800">
                  ✅ Showing saved reflection for this selection
                </p>
                <p className="text-xs text-purple-700 mt-1">
                  This reflection was previously generated and saved. Click "🔄 Regenerate" above to create a new version.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Statistics Summary - Only show for Release tab */}
        {activeTab === 'release' && (selectedVersions.length > 0 || selectedTeams.length > 0) && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Selection Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-2xl font-bold text-blue-600">
                  {(() => {
                    let filteredStories = [...stories];
                    if (!selectedVersions.includes('all') && selectedVersions.length > 0) {
                      filteredStories = filteredStories.filter(s => selectedVersions.includes(s.targetVersion));
                    }
                    if (!selectedTeams.includes('all') && selectedTeams.length > 0) {
                      filteredStories = filteredStories.filter(s => selectedTeams.includes(s.assignmentGroup));
                    }
                    return filteredStories.length;
                  })()}
                </div>
                <div className="text-xs text-gray-600 mt-1">Total Stories</div>
              </div>
              
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-2xl font-bold text-green-600">
                  {(() => {
                    if (!summary || !summary.epicSummaries) return 0;
                    // Count unique features (deduplicated like Combined View)
                    const allFeatures = new Set<string>();
                    summary.epicSummaries.forEach(epic => {
                      epic.features?.forEach(f => allFeatures.add(f));
                    });
                    return allFeatures.size;
                  })()}
                </div>
                <div className="text-xs text-gray-600 mt-1">Features</div>
              </div>
              
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-2xl font-bold text-purple-600">
                  {(() => {
                    if (!summary || !summary.epicSummaries) return 0;
                    // Count unique enhancements (deduplicated like Combined View)
                    const allEnhancements = new Set<string>();
                    summary.epicSummaries.forEach(epic => {
                      epic.enhancements?.forEach(e => allEnhancements.add(e));
                    });
                    return allEnhancements.size;
                  })()}
                </div>
                <div className="text-xs text-gray-600 mt-1">Enhancements</div>
              </div>
              
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-2xl font-bold text-red-600">
                  {(() => {
                    if (!summary || !summary.epicSummaries) return 0;
                    // Count unique bug fixes (deduplicated like Combined View)
                    const allBugFixes = new Set<string>();
                    summary.epicSummaries.forEach(epic => {
                      epic.bugFixThemes?.forEach(b => allBugFixes.add(b));
                    });
                    return allBugFixes.size;
                  })()}
                </div>
                <div className="text-xs text-gray-600 mt-1">Bug Fixes</div>
              </div>
              
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <div className="text-2xl font-bold text-orange-600">
                  {(() => {
                    let filteredStories = [...stories];
                    if (!selectedVersions.includes('all') && selectedVersions.length > 0) {
                      filteredStories = filteredStories.filter(s => selectedVersions.includes(s.targetVersion));
                    }
                    if (!selectedTeams.includes('all') && selectedTeams.length > 0) {
                      filteredStories = filteredStories.filter(s => selectedTeams.includes(s.assignmentGroup));
                    }
                    return filteredStories.reduce((sum, s) => sum + (s.storyPoints || 0), 0);
                  })()}
                </div>
                <div className="text-xs text-gray-600 mt-1">Story Points</div>
              </div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Tab Content */}
        {activeTab === 'release' && summary && (
          <div className="mt-6 space-y-6">
            <div className="border-t pt-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-md font-semibold text-gray-900">
                  Release: {summary.targetVersion}
                </h3>
                <div className="flex items-center gap-2">
                  {/* View Mode Toggle */}
                  <div className="flex items-center bg-gray-100 rounded-md p-1">
                    <button
                      onClick={() => setViewMode('combined')}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                        viewMode === 'combined'
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                      title="Show all items grouped by type (Features, Enhancements, Bugs)"
                    >
                      Combined View
                    </button>
                    <button
                      onClick={() => setViewMode('release-wise')}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                        viewMode === 'release-wise'
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                      title="Show items grouped by release/epic"
                    >
                      Release-wise
                    </button>
                  </div>
                  
                  <button
                    onClick={copyToClipboard}
                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
                    title="Copy as rich text (HTML)"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    Copy
                  </button>
                  {savedSummaries[getSummaryKey(selectedVersions, selectedTeams)] && (
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                      📁 Auto-saved
                    </span>
                  )}
                </div>
              </div>

              {(() => {
                // Group epics by assignment group
                const isAllReleasesSummary = summary.targetVersion === 'All Releases';
                const singleSelectedTeam = !selectedTeams.includes('all') && selectedTeams.length === 1
                  ? selectedTeams[0]
                  : null;

                const groupedByTeam = summary.epicSummaries.reduce((acc, epicSummary) => {
                  let team = epicSummary.assignmentGroup || 'Unassigned';

                  // When summarizing all releases, try to merge Unassigned epics
                  // into an existing team that already owns the same epic name.
                  if (isAllReleasesSummary && team === 'Unassigned') {
                    if (singleSelectedTeam) {
                      team = singleSelectedTeam;
                    } else {
                      const owningEpic = summary.epicSummaries.find(
                        e => e.epic === epicSummary.epic && e.assignmentGroup && e.assignmentGroup !== 'Unassigned'
                      );
                      if (owningEpic && owningEpic.assignmentGroup) {
                        team = owningEpic.assignmentGroup;
                      }
                    }
                  }

                  if (!acc[team]) {
                    acc[team] = [];
                  }
                  acc[team].push(epicSummary);
                  return acc;
                }, {} as Record<string, typeof summary.epicSummaries>);

                // Define colors for different teams
                const teamColors = [
                  'border-blue-500',
                  'border-green-500',
                  'border-purple-500',
                  'border-orange-500',
                  'border-pink-500',
                  'border-indigo-500',
                  'border-teal-500',
                  'border-red-500',
                ];

                const teamColorMap = new Map<string, string>();
                Object.keys(groupedByTeam).forEach((team, index) => {
                  teamColorMap.set(team, teamColors[index % teamColors.length]);
                });

                // Combined View: Group by epic/feature across all releases
                if (viewMode === 'combined') {
                  // Group all epics together (combining across releases/teams)
                  const epicMap = new Map<string, typeof summary.epicSummaries[0]>();
                  
                  summary.epicSummaries.forEach(epicSummary => {
                    const epicName = epicSummary.epic;
                    if (epicMap.has(epicName)) {
                      // Merge with existing epic
                      const existing = epicMap.get(epicName)!;
                      existing.features = [...new Set([...existing.features, ...epicSummary.features])];
                      existing.enhancements = [...new Set([...existing.enhancements, ...epicSummary.enhancements])];
                      existing.bugFixThemes = [...new Set([...existing.bugFixThemes, ...epicSummary.bugFixThemes])];
                    } else {
                      // Add new epic
                      epicMap.set(epicName, {
                        epic: epicName,
                        features: [...epicSummary.features],
                        enhancements: [...epicSummary.enhancements],
                        bugFixThemes: [...epicSummary.bugFixThemes],
                        assignmentGroup: epicSummary.assignmentGroup
                      });
                    }
                  });
                  
                  const combinedEpics = Array.from(epicMap.values());
                  
                  return (
                    <div className="space-y-6">
                      {combinedEpics.map((epicSummary, index) => (
                        <div key={index} className="border-l-4 border-blue-500 pl-4 bg-blue-50 rounded-r-lg p-4">
                          <h4 className="text-lg font-bold text-gray-900 mb-3">
                            {epicSummary.epic}
                          </h4>

                          {epicSummary.features.length > 0 && (
                            <div className="mb-3">
                              <p className="text-xs font-bold text-green-700 uppercase mb-2 flex items-center gap-1">
                                <span className="text-sm">✨</span>
                                Features
                              </p>
                              <ul className="list-disc list-inside space-y-1 ml-2">
                                {epicSummary.features.map((feature, i) => (
                                  <li key={i} className="text-sm text-gray-800">
                                    {feature}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {epicSummary.enhancements.length > 0 && (
                            <div className="mb-3">
                              <p className="text-xs font-bold text-purple-700 uppercase mb-2 flex items-center gap-1">
                                <span className="text-sm">🔧</span>
                                Enhancements
                              </p>
                              <ul className="list-disc list-inside space-y-1 ml-2">
                                {epicSummary.enhancements.map((enhancement, i) => (
                                  <li key={i} className="text-sm text-gray-800">
                                    {enhancement}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {epicSummary.bugFixThemes.length > 0 && (
                            <div className="mb-3">
                              <p className="text-xs font-bold text-red-700 uppercase mb-2 flex items-center gap-1">
                                <span className="text-sm">🐛</span>
                                Bug Fixes
                              </p>
                              <ul className="list-disc list-inside space-y-1 ml-2">
                                {epicSummary.bugFixThemes.map((bugFix, i) => (
                                  <li key={i} className="text-sm text-gray-800">
                                    {bugFix}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                }

                // Release-wise View: Group by team and epic (original view)
                return Object.entries(groupedByTeam).map(([team, epics]) => (
                  <div key={team} className="mb-8">
                    {/* Team Header */}
                    <div className={`flex items-center gap-2 mb-4 pb-2 border-b-2 ${teamColorMap.get(team)}`}>
                      <div className={`w-3 h-3 rounded-full ${teamColorMap.get(team)?.replace('border', 'bg')}`}></div>
                      <h3 className="text-lg font-bold text-gray-900">{team}</h3>
                    </div>

                    {/* Epics for this team */}
                    {epics.map((epicSummary, index) => (
                      <div key={index} className={`mb-6 border-l-4 ${teamColorMap.get(team)} pl-4 ml-4`}>
                        <h4 className="text-sm font-semibold text-gray-800 mb-2">
                          {epicSummary.epic}
                        </h4>

                        {epicSummary.features.length > 0 && (
                          <div className="mb-3">
                            <p className="text-xs font-medium text-gray-600 uppercase mb-1">
                              Features
                            </p>
                            <ul className="list-disc list-inside space-y-1">
                              {epicSummary.features.map((feature, i) => (
                                <li key={i} className="text-sm text-gray-700">
                                  {feature}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {epicSummary.enhancements.length > 0 && (
                          <div className="mb-3">
                            <p className="text-xs font-medium text-gray-600 uppercase mb-1">
                              Enhancements
                            </p>
                            <ul className="list-disc list-inside space-y-1">
                              {epicSummary.enhancements.map((enhancement, i) => (
                                <li key={i} className="text-sm text-gray-700">
                                  {enhancement}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {epicSummary.bugFixThemes.length > 0 && (
                          <div className="mb-3">
                            <p className="text-xs font-medium text-gray-600 uppercase mb-1">
                              Bug Fix Themes
                            </p>
                            <ul className="list-disc list-inside space-y-1">
                              {epicSummary.bugFixThemes.map((theme, i) => (
                                <li key={i} className="text-sm text-gray-700">
                                  {theme}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ));
              })()}
            </div>
          </div>
        )}

        {/* Year Reflection Tab Content */}
        {activeTab === 'reflection' && yearReflection && (
          <div className="mt-6 space-y-6">
            <div className="border-t pt-6">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-purple-900 flex items-center gap-2 mb-2">
                    <span>✨</span>
                    Executive Year-End Reflection
                  </h3>
                  <p className="text-sm text-gray-600">Strategic summary for executive leadership and board communications</p>
                </div>
                <div className="flex items-center gap-2">
                  {savedReflections[getSummaryKey(selectedVersions, selectedTeams)] && (
                    <>
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        📁 Auto-saved
                      </span>
                      <button
                        onClick={async () => {
                          const key = getSummaryKey(selectedVersions, selectedTeams);
                          const updated = { ...savedReflections };
                          delete updated[key];
                          setSavedReflections(updated);
                          setYearReflection(null);
                          
                          // Delete from backend
                          try {
                            await fetch(`/api/saved-summaries/${key}/reflection`, {
                              method: 'DELETE'
                            });
                          } catch (error) {
                            console.error('Failed to delete reflection from backend:', error);
                          }
                        }}
                        className="text-xs text-red-600 hover:text-red-800 underline"
                        title="Clear saved reflection"
                      >
                        Clear
                      </button>
                    </>
                  )}
                  <button
                    onClick={async () => {
                      try {
                        // Convert markdown to HTML for rich text copy with full styling
                        let html = '<div style="font-family: system-ui, -apple-system, sans-serif; font-size: 15px; line-height: 1.7; color: #374151;">';
                        const lines = yearReflection.split('\n');
                        let inList = false;
                        
                        for (const line of lines) {
                          if (!line.trim()) {
                            if (inList) { html += '</ul>'; inList = false; }
                            continue;
                          }
                          
                          if (line.startsWith('### ')) {
                            if (inList) { html += '</ul>'; inList = false; }
                            const text = line.substring(4);
                            html += `<h3 style="font-family: system-ui, -apple-system, sans-serif; font-size: 18px; font-weight: 700; color: #111827; margin-top: 24px; margin-bottom: 12px; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px; line-height: 1.4;">${text}</h3>`;
                          }
                          else if (line.match(/^[\*\-]\s+/)) {
                            if (!inList) { html += '<ul style="margin: 16px 0 16px 24px; padding: 0; list-style-type: disc;">'; inList = true; }
                            let text = line.replace(/^[\*\-]\s+/, '');
                            text = text.replace(/\{([^}]+?)\}/g, '<span style="background-color: #fef3c7; color: #92400e; padding: 2px 8px; border-radius: 4px; font-weight: 600; font-size: 14px; border: 1px solid #fde68a;">📝 $1</span>');
                            text = text.replace(/\*\*(.+?)\*\*/g, '<strong style="font-weight: 600; color: #111827;">$1</strong>');
                            html += `<li style="margin-bottom: 12px; color: #374151; line-height: 1.7; font-size: 15px;">${text}</li>`;
                          }
                          else {
                            if (inList) { html += '</ul>'; inList = false; }
                            let text = line;
                            text = text.replace(/\{([^}]+?)\}/g, '<span style="background-color: #fef3c7; color: #92400e; padding: 2px 8px; border-radius: 4px; font-weight: 600; font-size: 14px; border: 1px solid #fde68a;">📝 $1</span>');
                            text = text.replace(/\*\*(.+?)\*\*/g, '<strong style="font-weight: 600; color: #111827;">$1</strong>');
                            html += `<p style="margin-bottom: 16px; color: #374151; line-height: 1.7; font-size: 15px;">${text}</p>`;
                          }
                        }
                        
                        if (inList) html += '</ul>';
                        html += '</div>';
                        
                        // Copy both HTML and plain text
                        const clipboardItem = new ClipboardItem({
                          'text/html': new Blob([html], { type: 'text/html' }),
                          'text/plain': new Blob([yearReflection], { type: 'text/plain' })
                        });
                        
                        await navigator.clipboard.write([clipboardItem]);
                        setReflectionCopied(true);
                        setTimeout(() => setReflectionCopied(false), 2000);
                      } catch (err) {
                        console.error('Copy failed:', err);
                        // Fallback to plain text
                        await navigator.clipboard.writeText(yearReflection);
                        setReflectionCopied(true);
                        setTimeout(() => setReflectionCopied(false), 2000);
                      }
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm rounded-md hover:bg-purple-700 transition-colors"
                    title="Copy reflection"
                  >
                    {reflectionCopied ? (
                      <>
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        Copied!
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="prose prose-lg max-w-none">
                <div className="bg-white rounded-xl p-8 border border-gray-200 shadow">
                  <div 
                    className="text-gray-800"
                    style={{ 
                      fontSize: '15px',
                      lineHeight: '1.7'
                    }}
                    dangerouslySetInnerHTML={{
                      __html: (() => {
                        let markdown = yearReflection;
                        let html = '';
                        
                        // Split into lines for processing
                        const lines = markdown.split('\n');
                        let inList = false;
                        
                        for (let i = 0; i < lines.length; i++) {
                          let line = lines[i];
                          
                          // Skip empty lines
                          if (!line.trim()) {
                            if (inList) {
                              html += '</ul>';
                              inList = false;
                            }
                            continue;
                          }
                          
                          // Headers
                          if (line.startsWith('### ')) {
                            if (inList) { html += '</ul>'; inList = false; }
                            const text = line.substring(4);
                            html += `<h3 class="text-lg font-bold text-gray-900 mt-6 mb-3 pb-2 border-b border-gray-200">${text}</h3>`;
                          }
                          else if (line.startsWith('## ')) {
                            if (inList) { html += '</ul>'; inList = false; }
                            const text = line.substring(3);
                            html += `<h2 class="text-xl font-bold text-gray-900 mt-6 mb-4 pb-2 border-b-2 border-gray-200">${text}</h2>`;
                          }
                          // Bullet points
                          else if (line.match(/^[\*\-]\s+/)) {
                            if (!inList) {
                              html += '<ul class="list-disc ml-6 my-4 space-y-3">';
                              inList = true;
                            }
                            let text = line.replace(/^[\*\-]\s+/, '');
                            // Convert placeholders {text} to styled spans
                            text = text.replace(/\{([^}]+?)\}/g, '<span class="bg-yellow-100 text-yellow-800 px-2 py-1 rounded border border-yellow-300 text-sm font-medium">📝 $1</span>');
                            // Convert bold
                            text = text.replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-gray-900">$1</strong>');
                            html += `<li class="mb-3 leading-relaxed">${text}</li>`;
                          }
                          // Regular paragraphs
                          else {
                            if (inList) { html += '</ul>'; inList = false; }
                            let text = line;
                            // Convert placeholders {text} to styled spans
                            text = text.replace(/\{([^}]+?)\}/g, '<span class="bg-yellow-100 text-yellow-800 px-2 py-1 rounded border border-yellow-300 text-sm font-medium">📝 $1</span>');
                            // Convert bold
                            text = text.replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-gray-900">$1</strong>');
                            html += `<p class="mb-4 text-gray-700 leading-relaxed">${text}</p>`;
                          }
                        }
                        
                        if (inList) {
                          html += '</ul>';
                        }
                        
                        return html;
                      })()
                    }}
                  />
                </div>
              </div>

              <div className="mt-4 p-4 bg-purple-50 border border-purple-200 rounded-lg">
                <p className="text-xs text-purple-800">
                  <strong>💡 Usage Tips:</strong> This reflection is crafted for executive audiences. Use it in board presentations, 
                  executive summaries, year-end reports, or organizational communications. The content emphasizes business impact 
                  and strategic value over technical details.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
