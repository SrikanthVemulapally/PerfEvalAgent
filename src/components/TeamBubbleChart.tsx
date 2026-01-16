import { useState, useMemo } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ZAxis } from 'recharts';
import { EngineerMetrics } from '../types';
import { getTeamDisplayName } from '../config/teamNames';

interface TeamBubbleChartProps {
  engineerMetrics: EngineerMetrics[];
}

interface TeamMetrics {
  team: string;
  totalStoryPoints: number;
  totalStories: number;
  totalDefectsFixed: number;
  weightedDefectScore: number;
  contributionScore: number;
  engineerCount: number;
  avgStoryPointsPerEngineer: number;
}

const TEAM_COLORS = [
  { primary: '#3b82f6', gradient: 'from-blue-400 to-blue-600' },
  { primary: '#10b981', gradient: 'from-green-400 to-green-600' },
  { primary: '#8b5cf6', gradient: 'from-purple-400 to-purple-600' },
  { primary: '#f59e0b', gradient: 'from-amber-400 to-amber-600' },
  { primary: '#ec4899', gradient: 'from-pink-400 to-pink-600' },
  { primary: '#6366f1', gradient: 'from-indigo-400 to-indigo-600' },
  { primary: '#14b8a6', gradient: 'from-teal-400 to-teal-600' },
  { primary: '#ef4444', gradient: 'from-red-400 to-red-600' },
];

export default function TeamBubbleChart({ engineerMetrics }: TeamBubbleChartProps) {
  const [hoveredTeam, setHoveredTeam] = useState<string | null>(null);

  // Calculate team-level metrics
  const teamMetrics = useMemo(() => {
    const teamMap = new Map<string, TeamMetrics>();

    engineerMetrics.forEach((engineer) => {
      const team = engineer.assignmentGroup;
      if (!teamMap.has(team)) {
        teamMap.set(team, {
          team,
          totalStoryPoints: 0,
          totalStories: 0,
          totalDefectsFixed: 0,
          weightedDefectScore: 0,
          contributionScore: 0,
          engineerCount: 0,
          avgStoryPointsPerEngineer: 0,
        });
      }

      const teamData = teamMap.get(team)!;
      teamData.totalStoryPoints += engineer.storyPointsCompleted;
      teamData.totalStories += engineer.storiesCompleted;
      teamData.totalDefectsFixed += engineer.defectsFixed;
      teamData.weightedDefectScore += engineer.weightedDefectScore;
      teamData.contributionScore += engineer.contributionScore;
      teamData.engineerCount += 1;
    });

    // Calculate averages and efficiency
    const teams = Array.from(teamMap.values()).map((team) => ({
      ...team,
      avgStoryPointsPerEngineer: team.totalStoryPoints / team.engineerCount,
      avgContributionPerEngineer: team.contributionScore / team.engineerCount,
    }));

    // Sort by average contribution per engineer (team productivity/efficiency)
    return teams.sort((a, b) => b.avgContributionPerEngineer - a.avgContributionPerEngineer);
  }, [engineerMetrics]);

  if (teamMetrics.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-500">
        No team data available
      </div>
    );
  }

  // Prepare chart data
  const chartData = teamMetrics.map((team, index) => ({
    x: team.totalStoryPoints,
    y: team.avgContributionPerEngineer,
    z: team.avgContributionPerEngineer,
    totalContribution: team.contributionScore,
    weightedDefectScore: team.weightedDefectScore,
    team: team.team,
    engineerCount: team.engineerCount,
    totalStories: team.totalStories,
    totalDefectsFixed: team.totalDefectsFixed,
    avgStoryPointsPerEngineer: Math.round(team.avgStoryPointsPerEngineer),
    colors: TEAM_COLORS[index % TEAM_COLORS.length],
    isTopPerformer: index < 3,
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-4 rounded-lg shadow-lg border-2 border-gray-200">
          <p className="font-bold text-lg mb-2" style={{ color: data.colors.primary }}>
            {getTeamDisplayName(data.team)}
          </p>
          <div className="space-y-1 text-sm">
            <p className="text-gray-700">
              <span className="font-semibold">👥 Engineers:</span> {data.engineerCount}
            </p>
            <p className="text-gray-700">
              <span className="font-semibold">📊 Total Story Points:</span> {data.x}
            </p>
            <p className="text-gray-700">
              <span className="font-semibold">📈 Avg Points/Engineer:</span> {data.avgStoryPointsPerEngineer}
            </p>
            <p className="text-gray-700">
              <span className="font-semibold">✅ Stories Completed:</span> {data.totalStories}
            </p>
            <p className="text-gray-700">
              <span className="font-semibold">🐛 Defects Fixed:</span> {data.totalDefectsFixed}
            </p>
            <p className="text-gray-600 text-xs">
              <span className="font-semibold">⚖️ Defect Score:</span> {data.weightedDefectScore.toFixed(1)}
            </p>
            <p className="text-blue-600 font-bold mt-2">
              <span className="font-semibold">🏆 Avg Contribution:</span> {data.z.toFixed(1)}
            </p>
            <p className="text-gray-500 text-xs">
              Total: {data.totalContribution.toFixed(1)}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Chart */}
      <ResponsiveContainer width="100%" height={450}>
        <ScatterChart margin={{ top: 20, right: 40, bottom: 50, left: 70 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            type="number"
            dataKey="x"
            name="Story Points"
            label={{ value: 'Total Story Points Completed', position: 'bottom', offset: 30, style: { fontSize: 12, fill: '#6b7280' } }}
            stroke="#9ca3af"
            domain={['dataMin - 50', 'dataMax + 50']}
            tick={{ fontSize: 11 }}
            tickFormatter={(value) => Math.round(value).toString()}
          />
          <YAxis
            type="number"
            dataKey="y"
            name="Avg Contribution"
            label={{ value: 'Avg Contribution Per Engineer', angle: -90, position: 'insideLeft', offset: 10, style: { fontSize: 12, fill: '#6b7280' } }}
            stroke="#9ca3af"
            domain={['dataMin - 10', 'dataMax + 20']}
            tick={{ fontSize: 11 }}
            tickFormatter={(value) => Math.round(value).toString()}
          />
          <ZAxis type="number" dataKey="z" range={[500, 2500]} name="Contribution" />
          <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
          <Scatter
            data={chartData}
            onMouseEnter={(data: any) => setHoveredTeam(data.team)}
            onMouseLeave={() => setHoveredTeam(null)}
          >
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.colors.primary}
                fillOpacity={hoveredTeam === entry.team ? 0.9 : 0.75}
                stroke={entry.isTopPerformer ? '#f59e0b' : entry.colors.primary}
                strokeWidth={entry.isTopPerformer ? 4 : hoveredTeam === entry.team ? 3 : 1}
                style={{
                  filter: hoveredTeam === entry.team ? 'drop-shadow(0 4px 8px rgba(0,0,0,0.2))' : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>

      {/* Team Legend - Compact Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
        {chartData.map((team) => (
          <div
            key={team.team}
            className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md transition-all cursor-pointer border ${hoveredTeam === team.team
              ? 'bg-gray-50 border-gray-300 shadow-sm'
              : 'border-transparent hover:border-gray-200'
              }`}
            onMouseEnter={() => setHoveredTeam(team.team)}
            onMouseLeave={() => setHoveredTeam(null)}
          >
            <div
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: team.colors.primary }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-900 truncate leading-tight" title={team.team}>
                {getTeamDisplayName(team.team)}
              </p>
              <p className="text-[10px] text-gray-500 leading-tight">
                {team.engineerCount} eng • {team.x} pts
              </p>
            </div>
            {team.isTopPerformer && (
              <span className="text-amber-500 text-sm flex-shrink-0">🏆</span>
            )}
          </div>
        ))}
      </div>

      {/* Top Performers - Redesigned */}
      <div className="bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 rounded-xl p-5 border border-amber-200">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-2xl">🏆</span>
          <h4 className="text-base font-bold text-gray-900">Top Performing Teams</h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {chartData.slice(0, 3).map((team, index) => (
            <div
              key={team.team}
              className="bg-white rounded-lg p-4 shadow-sm border-2 border-transparent hover:border-amber-300 transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-3xl">
                    {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                  </span>
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: team.colors.primary }}
                  />
                </div>
                <span className="text-xs font-semibold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full">
                  #{index + 1}
                </span>
              </div>
              <p className="font-bold text-sm text-gray-900 mb-3 truncate" title={team.team}>
                {getTeamDisplayName(team.team)}
              </p>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600">👥 Engineers</span>
                  <span className="font-semibold text-gray-900">{team.engineerCount}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600">📊 Story Points</span>
                  <span className="font-semibold text-gray-900">{team.x}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600">🏆 Avg Score</span>
                  <span className="font-semibold text-blue-600">{team.z.toFixed(1)}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">Total Score</span>
                  <span className="font-medium text-gray-500">{team.totalContribution.toFixed(0)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
