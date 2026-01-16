import { useState, useMemo } from 'react';
import { Story } from '../types';

interface ProjectProgressDashboardProps {
  stories: Story[]; // All stories for epic grouping
  filteredStories: Story[]; // Pre-filtered stories from central filter
}

export default function ProjectProgressDashboard({ stories, filteredStories }: ProjectProgressDashboardProps) {
  const [generatingUpdates, setGeneratingUpdates] = useState(false);
  const [generatingRisks, setGeneratingRisks] = useState(false);
  const [updates, setUpdates] = useState<string[]>([]);
  const [risks, setRisks] = useState<{ level: string; description: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hoveredEpic, setHoveredEpic] = useState<string | null>(null);

  // filteredStories is now passed as a prop from the centralized filter

  // Calculate real metrics from filtered data
  const metrics = useMemo(() => {
    const completed = filteredStories.filter(s => 
      ['Complete', 'Done', 'Completed', 'Closed'].includes(s.state)
    );
    const inProgress = filteredStories.filter(s => 
      ['In Progress', 'In Development', 'Active'].includes(s.state)
    );
    
    // Use sprintId for metrics - normalized 3-digit sprint numbers
    // Fallback for old data: extract from sprint name if sprintId is missing
    const sprintIds = Array.from(new Set(filteredStories.map(s => {
      if (s.sprintId) return s.sprintId;
      const match = s.sprint?.match(/\d{3}/);
      return match ? match[0] : '000';
    }).filter(Boolean)))
      .sort((a, b) => {
        if (a === '000') return 1;
        if (b === '000') return -1;
        return parseInt(a) - parseInt(b);
      });
    const versions = Array.from(new Set(filteredStories.map(s => s.targetVersion).filter(Boolean)));
    
    // Current sprint is the latest sprint ID
    const currentSprintId = sprintIds.length > 0 ? sprintIds[sprintIds.length - 1] : 'N/A';
    
    return {
      totalStories: filteredStories.length,
      completedStories: completed.length,
      inProgressStories: inProgress.length,
      progressPercentage: filteredStories.length > 0 ? Math.round((completed.length / filteredStories.length) * 100) : 0,
      currentSprint: currentSprintId,
      allSprints: sprintIds,
      targetVersions: versions,
    };
  }, [filteredStories]);

  // Group by epic with sprint timeline data (use filtered stories)
  const epicGanttData = useMemo(() => {
    const grouped = filteredStories.reduce((acc, story) => {
      const epic = story.epic || 'Ungrouped';
      if (!acc[epic]) {
        acc[epic] = { 
          total: 0, 
          completed: 0, 
          inProgress: 0,
          sprintIds: new Set<string>()
        };
      }
      acc[epic].total++;
      // Use sprintId if available, otherwise extract from sprint name (fallback for old data)
      const sprintId = story.sprintId || (() => {
        const match = story.sprint?.match(/\d{3}/);
        return match ? match[0] : '000';
      })();
      if (sprintId) {
        acc[epic].sprintIds.add(sprintId);
      }
      if (['Complete', 'Done', 'Completed', 'Closed'].includes(story.state)) {
        acc[epic].completed++;
      } else if (['In Progress', 'In Development', 'Active'].includes(story.state)) {
        acc[epic].inProgress++;
      }
      return acc;
    }, {} as Record<string, { total: number; completed: number; inProgress: number; sprintIds: Set<string> }>);

    const allSprintIds = metrics.allSprints;
    
    return Object.entries(grouped)
      .map(([epic, data]) => {
        const sprintIdList = Array.from(data.sprintIds).sort((a, b) => {
          if (a === '000') return 1;
          if (b === '000') return -1;
          return parseInt(a) - parseInt(b);
        });
        const startSprintIndex = allSprintIds.indexOf(sprintIdList[0]);
        const endSprintIndex = allSprintIds.indexOf(sprintIdList[sprintIdList.length - 1]);
        
        return {
          epic,
          ...data,
          percentage: Math.round((data.completed / data.total) * 100),
          startSprint: sprintIdList[0],
          endSprint: sprintIdList[sprintIdList.length - 1],
          startSprintIndex,
          endSprintIndex,
          duration: endSprintIndex - startSprintIndex + 1,
        };
      })
      .sort((a, b) => b.completed - a.completed);
  }, [filteredStories, metrics.allSprints]);

  // Generate updates using LLM
  const generateUpdates = async () => {
    setGeneratingUpdates(true);
    setError(null);
    
    try {
      const generatedUpdates = [
        `Overall progress: ${metrics.progressPercentage}% complete (${metrics.completedStories}/${metrics.totalStories} stories)`,
        `Current sprint: ${metrics.currentSprint} with ${metrics.inProgressStories} stories in progress`,
        ...epicGanttData.slice(0, 3).map(e => 
          `${e.epic}: ${e.completed}/${e.total} stories completed (${e.percentage}%)`
        ),
        metrics.progressPercentage >= 90 ? 'Project nearing completion - final testing phase' :
        metrics.progressPercentage >= 70 ? 'Strong progress - on track for delivery' :
        metrics.progressPercentage >= 50 ? 'Mid-project - steady progress' :
        'Early phase - ramping up development',
      ];

      setUpdates(generatedUpdates);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate updates');
    } finally {
      setGeneratingUpdates(false);
    }
  };

  // Generate risks using data analysis
  const generateRisks = async () => {
    setGeneratingRisks(true);
    setError(null);
    
    try {
      const analyzedRisks: { level: string; description: string }[] = [];

      const blocked = stories.filter(s => s.state.toLowerCase().includes('blocked'));
      if (blocked.length > 0) {
        analyzedRisks.push({
          level: 'high',
          description: `${blocked.length} stories are blocked and need attention`
        });
      }

      const lowProgressEpics = epicGanttData.filter(e => e.percentage < 30 && e.total > 5);
      if (lowProgressEpics.length > 0) {
        analyzedRisks.push({
          level: 'medium',
          description: `${lowProgressEpics.length} epics have less than 30% completion`
        });
      }

      if (metrics.progressPercentage < 50 && metrics.totalStories > 100) {
        analyzedRisks.push({
          level: 'medium',
          description: 'Overall progress below 50% - may need resource allocation review'
        });
      }

      if (metrics.inProgressStories > metrics.completedStories * 0.5) {
        analyzedRisks.push({
          level: 'low',
          description: 'High number of in-progress stories - consider focusing efforts'
        });
      }

      setRisks(analyzedRisks.length > 0 ? analyzedRisks : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze risks');
    } finally {
      setGeneratingRisks(false);
    }
  };

  return (
    <main className="pt-6 px-4 sm:px-6 lg:px-8 pb-8 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="max-w-7xl mx-auto">
          {/* Main Progress Section */}
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-gray-600 text-sm mb-1">Overall Progress</div>
                  <div className="text-4xl font-bold text-blue-600">{metrics.progressPercentage}%</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-600 text-sm mb-1">Current Sprint</div>
                  <div className="text-xl font-bold text-gray-900">{metrics.currentSprint}</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-600 text-sm mb-1">Total Stories</div>
                  <div className="text-4xl font-bold text-gray-900">{metrics.totalStories}</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-600 text-sm mb-1">Completed</div>
                  <div className="text-4xl font-bold text-green-600">{metrics.completedStories}</div>
                </div>
              </div>
            </div>

            {/* Gantt Chart - Full Width */}
            <div className="bg-white rounded-xl shadow-md p-4 border border-gray-200">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-1 flex items-center gap-2">
                <span className="w-1 h-5 bg-blue-500 rounded-full"></span>
                Epic Timeline (Gantt View)
              </h3>
              <p className="text-[11px] text-gray-500 mb-3">
                Hover over an epic row to highlight it and see its completion details and sprint span below.
              </p>

              <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                <div className="min-w-[900px]">
                  {/* Sprint Headers */}
                  <div className="flex mb-2">
                    <div className="w-56 flex-shrink-0"></div>
                    <div className="flex flex-1">
                      {metrics.allSprints.map((sprintId, idx) => {
                        // sprintId is already normalized (e.g., "341", "350", "000")
                        let showLabel = true;
                        if (idx > 0) {
                          const prevSprintId = metrics.allSprints[idx - 1];
                          if (prevSprintId === sprintId) {
                            showLabel = false;
                          }
                        }

                        return (
                          <div
                            key={idx}
                            className="flex-1 text-center text-[11px] text-gray-700 border-l border-gray-200 px-1.5 font-medium"
                          >
                            {showLabel ? sprintId : ''}
                          </div>
                        );
                      })}
                    </div>
                    <div className="w-20 flex-shrink-0 text-center text-[10px] text-gray-700 font-medium">Status</div>
                  </div>

                {/* Gantt Rows */}
                <div className="space-y-0.5">
                  {epicGanttData.map((epic, index) => {
                    const totalWidth = 100;
                    const sprintWidth = totalWidth / metrics.allSprints.length;
                    const barLeft = epic.startSprintIndex * sprintWidth;
                    const barWidth = epic.duration * sprintWidth;
                    const barTooSmall = barWidth < 6; // very short bars can't nicely show centered text

                    return (
                      <div
                        key={index}
                        className={`flex items-center rounded transition-colors duration-150 ${
                          hoveredEpic === epic.epic ? 'bg-blue-50/70' : ''
                        }`}
                        onMouseEnter={() => setHoveredEpic(epic.epic)}
                        onMouseLeave={() => setHoveredEpic(prev => (prev === epic.epic ? null : prev))}
                      >
                        <div className="w-56 flex-shrink-0 text-[10px] sm:text-[11px] text-gray-700 truncate pr-2" title={epic.epic}>
                          {epic.epic}
                        </div>
                        <div className="flex-1 relative h-3 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="absolute h-full rounded-full flex items-center justify-center px-1 shadow-sm transition-all duration-200"
                            style={{
                              left: `${barLeft}%`,
                              width: `${barWidth}%`,
                              background: `linear-gradient(to right,
                                ${epic.percentage >= 75 ? '#10B981' : epic.percentage >= 50 ? '#3B82F6' : epic.percentage >= 25 ? '#F59E0B' : '#EF4444'} ${epic.percentage}%,
                                #E5E7EB ${epic.percentage}%)`,
                              opacity: hoveredEpic === epic.epic ? 1 : 0.95,
                            }}
                          >
                            {!barTooSmall && (
                              <span className="text-[8px] font-semibold text-gray-800">
                                {epic.completed}/{epic.total}
                              </span>
                            )}
                          </div>

                          {/* Tooltip-style popup over the bar when hovered */}
                          {hoveredEpic === epic.epic && (() => {
                            const startNum = epic.startSprint;
                            const endNum = epic.endSprint;

                            return (
                              <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-white border border-blue-100 rounded-md px-2 py-1 shadow-md text-[10px] sm:text-[11px] text-gray-700 whitespace-nowrap z-10">
                                <span className="font-semibold text-gray-900 mr-2">{epic.completed}/{epic.total}</span>
                                <span className="text-gray-500 mr-2">{epic.percentage}%</span>
                                <span className="text-gray-500">Sprints:</span>{' '}
                                <span className="font-medium text-gray-900">{startNum} → {endNum}</span>
                              </div>
                            );
                          })()}
                        </div>
                        <div className="w-20 flex-shrink-0 text-center text-[11px] font-medium">
                          <span className={`${
                            epic.percentage >= 75 ? 'text-green-600' :
                            epic.percentage >= 50 ? 'text-blue-600' :
                            epic.percentage >= 25 ? 'text-yellow-600' : 'text-red-600'
                          }`}>
                            {epic.percentage}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                  {/* Legend */}
                  <div className="mt-4 flex flex-wrap gap-4 text-xs text-gray-600">
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-green-500 rounded"></div>
                      <span>≥75%</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-blue-500 rounded"></div>
                      <span>50-74%</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-yellow-500 rounded"></div>
                      <span>25-49%</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 bg-red-500 rounded"></div>
                      <span>&lt;25%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Updates and Risks - Two Columns Below */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Updates Panel */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Updates</h3>
                <button
                  onClick={generateUpdates}
                  disabled={generatingUpdates}
                  className="text-xs text-blue-600 hover:text-blue-700 underline disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {generatingUpdates ? 'Generating...' : '🤖 AI Analysis'}
                </button>
              </div>
              
              {updates.length > 0 ? (
                <div className="space-y-2 text-sm text-gray-700">
                  {updates.map((update, i) => (
                    <div key={i} className="flex gap-2">
                      <span className="text-blue-500">•</span>
                      <span>{update}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-500 text-center py-4 bg-gray-50 rounded">
                  Click "AI Analysis" to generate project updates
                </div>
              )}
            </div>

            {/* Risks Panel */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Open Risks</h3>
                <button
                  onClick={generateRisks}
                  disabled={generatingRisks}
                  className="text-xs text-blue-600 hover:text-blue-700 underline disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {generatingRisks ? 'Analyzing...' : '🤖 AI Analysis'}
                </button>
              </div>
              
              {risks.length > 0 ? (
                <div className="space-y-3">
                  {risks.map((risk, i) => (
                    <div key={i} className="flex gap-2 items-start p-3 bg-gray-50 rounded-lg">
                      <span className={`text-xs font-bold px-2 py-1 rounded text-white ${
                        risk.level === 'high' ? 'bg-red-500' :
                        risk.level === 'medium' ? 'bg-yellow-500' : 'bg-blue-500'
                      }`}>
                        {risk.level.toUpperCase()}
                      </span>
                      <span className="text-sm text-gray-700 flex-1">{risk.description}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4">
                  <div className="text-4xl font-bold text-green-500">NONE</div>
                  <div className="text-xs text-gray-500 mt-2">
                    Click "AI Analysis" to analyze potential risks
                  </div>
                </div>
              )}
            </div>

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
