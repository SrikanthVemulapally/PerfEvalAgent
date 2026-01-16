import { useMemo } from 'react';
import { EngineerMetrics } from '../types';
import { getTeamDisplayName } from '../config/teamNames';

interface TeamHierarchyChartProps {
  engineerMetrics: EngineerMetrics[];
}

// Consistent pastel color palette used across the entire app
const TEAM_COLORS = [
  { bg: 'bg-blue-100', border: 'border-blue-300', text: 'text-blue-700', hex: '#DBEAFE' },
  { bg: 'bg-emerald-100', border: 'border-emerald-300', text: 'text-emerald-700', hex: '#D1FAE5' },
  { bg: 'bg-violet-100', border: 'border-violet-300', text: 'text-violet-700', hex: '#EDE9FE' },
  { bg: 'bg-amber-100', border: 'border-amber-300', text: 'text-amber-700', hex: '#FEF3C7' },
  { bg: 'bg-pink-100', border: 'border-pink-300', text: 'text-pink-700', hex: '#FCE7F3' },
  { bg: 'bg-teal-100', border: 'border-teal-300', text: 'text-teal-700', hex: '#CCFBF1' },
  { bg: 'bg-indigo-100', border: 'border-indigo-300', text: 'text-indigo-700', hex: '#E0E7FF' },
  { bg: 'bg-rose-100', border: 'border-rose-300', text: 'text-rose-700', hex: '#FFE4E6' },
];

export default function TeamHierarchyChart({ engineerMetrics }: TeamHierarchyChartProps) {
  const hierarchyData = useMemo(() => {
    if (engineerMetrics.length === 0) return [];

    // Group engineers by team
    const teamMap = new Map<string, EngineerMetrics[]>();
    engineerMetrics.forEach((engineer) => {
      const team = engineer.assignmentGroup;
      if (!teamMap.has(team)) {
        teamMap.set(team, []);
      }
      teamMap.get(team)!.push(engineer);
    });

    // Calculate team metrics and sort by average contribution per engineer
    const teams = Array.from(teamMap.entries())
      .map(([team, engineers]) => {
        const totalContribution = engineers.reduce((sum, e) => sum + e.contributionScore, 0);
        const avgContribution = totalContribution / engineers.length;
        const sortedEngineers = [...engineers].sort((a, b) => b.contributionScore - a.contributionScore);
        
        return {
          team,
          displayName: getTeamDisplayName(team),
          engineers: sortedEngineers,
          totalContribution,
          avgContribution,
          engineerCount: engineers.length,
        };
      })
      .sort((a, b) => b.avgContribution - a.avgContribution);

    return teams;
  }, [engineerMetrics]);

  const maxContribution = useMemo(() => {
    return Math.max(...engineerMetrics.map(e => e.contributionScore), 1);
  }, [engineerMetrics]);

  if (hierarchyData.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-500">
        No data available
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-xl font-bold text-gray-900 mb-1">Team & Engineer Hierarchy</h3>
          <p className="text-sm text-gray-600">
            Teams sorted by average contribution per engineer • Bar width represents contribution score
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">Total Engineers</p>
          <p className="text-2xl font-bold text-gray-900">{engineerMetrics.length}</p>
        </div>
      </div>

      {/* Hierarchy View */}
      <div className="space-y-6">
        {hierarchyData.map((teamData, teamIndex) => {
          const colorScheme = TEAM_COLORS[teamIndex % TEAM_COLORS.length];
          
          return (
            <div key={teamData.team} className="bg-white rounded-xl border-2 border-gray-200 overflow-hidden shadow-sm">
              {/* Team Header */}
              <div className={`${colorScheme.bg} border-b-2 ${colorScheme.border} px-6 py-4`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${colorScheme.border} border-2`} />
                    <h4 className={`text-lg font-bold ${colorScheme.text}`}>
                      {teamData.displayName}
                    </h4>
                  </div>
                  <div className="flex items-center gap-6 text-sm">
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Engineers</p>
                      <p className={`text-lg font-bold ${colorScheme.text}`}>{teamData.engineerCount}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Total Score</p>
                      <p className={`text-lg font-bold ${colorScheme.text}`}>{teamData.totalContribution.toFixed(0)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Avg per Engineer</p>
                      <p className={`text-lg font-bold ${colorScheme.text}`}>{teamData.avgContribution.toFixed(1)}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Engineers List */}
              <div className="p-6 space-y-3">
                {teamData.engineers.map((engineer, engIndex) => {
                  const widthPercent = (engineer.contributionScore / maxContribution) * 100;
                  const isTopPerformer = engIndex < 3;
                  
                  return (
                    <div key={engineer.engineer} className="group">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-sm font-medium text-gray-700 min-w-[200px]">
                          {engineer.engineer}
                        </span>
                        <div className="flex-1 flex items-center gap-2">
                          <div className="flex-1 bg-gray-100 rounded-full h-8 relative overflow-hidden">
                            <div
                              className={`h-full ${colorScheme.bg} ${colorScheme.border} border-r-4 transition-all duration-300 group-hover:opacity-90 flex items-center justify-end px-3`}
                              style={{ width: `${Math.max(widthPercent, 2)}%` }}
                            >
                              <span className={`text-xs font-bold ${colorScheme.text}`}>
                                {engineer.contributionScore.toFixed(0)}
                              </span>
                            </div>
                          </div>
                          {isTopPerformer && (
                            <span className="text-lg" title="Top 3 in team">
                              {engIndex === 0 ? '🥇' : engIndex === 1 ? '🥈' : '🥉'}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 ml-[212px] text-xs text-gray-500">
                        <span>📊 {engineer.storiesCompleted} stories</span>
                        <span>⭐ {engineer.storyPointsCompleted} points</span>
                        <span>🐛 {engineer.defectsFixed} defects</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 p-5">
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Team Colors</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {hierarchyData.map((team, index) => {
            const colorScheme = TEAM_COLORS[index % TEAM_COLORS.length];
            return (
              <div
                key={team.team}
                className={`flex items-center gap-3 px-4 py-3 ${colorScheme.bg} rounded-lg border ${colorScheme.border}`}
              >
                <div className={`w-3 h-3 rounded-full ${colorScheme.border} border-2`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold ${colorScheme.text} truncate`} title={team.displayName}>
                    {team.displayName}
                  </p>
                  <p className="text-xs text-gray-600">{team.engineerCount} engineers</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
