import { useState, useMemo } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis, Legend } from 'recharts';
import { EngineerMetrics } from '../types';
import { getTeamDisplayName } from '../config/teamNames';

interface EngineerBubbleChartProps {
  engineerMetrics: EngineerMetrics[];
}

const TEAM_COLORS = [
  { base: '#3B82F6', light: '#60A5FA', dark: '#2563EB' },  // Blue
  { base: '#10B981', light: '#34D399', dark: '#059669' },  // Emerald
  { base: '#8B5CF6', light: '#A78BFA', dark: '#7C3AED' },  // Violet
  { base: '#F59E0B', light: '#FBBF24', dark: '#D97706' },  // Amber
  { base: '#EC4899', light: '#F472B6', dark: '#DB2777' },  // Pink
  { base: '#14B8A6', light: '#2DD4BF', dark: '#0D9488' },  // Teal
  { base: '#F97316', light: '#FB923C', dark: '#EA580C' },  // Orange
  { base: '#EF4444', light: '#F87171', dark: '#DC2626' },  // Red
  { base: '#6366F1', light: '#818CF8', dark: '#4F46E5' },  // Indigo
  { base: '#84CC16', light: '#A3E635', dark: '#65A30D' },  // Lime
  { base: '#06B6D4', light: '#22D3EE', dark: '#0891B2' },  // Cyan
  { base: '#A855F7', light: '#C084FC', dark: '#9333EA' },  // Purple
  { base: '#F43F5E', light: '#FB7185', dark: '#E11D48' },  // Rose
  { base: '#0EA5E9', light: '#38BDF8', dark: '#0284C7' },  // Sky
  { base: '#22C55E', light: '#4ADE80', dark: '#16A34A' },  // Green
  { base: '#EAB308', light: '#FACC15', dark: '#CA8A04' },  // Yellow
  { base: '#D946EF', light: '#E879F9', dark: '#C026D3' },  // Fuchsia
  { base: '#64748B', light: '#94A3B8', dark: '#475569' },  // Slate
];

export default function EngineerBubbleChart({ engineerMetrics }: EngineerBubbleChartProps) {
  const [hoveredEngineer, setHoveredEngineer] = useState<string | null>(null);
  const [showAllTeams, setShowAllTeams] = useState(false);

  if (engineerMetrics.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-500">
        No data available
      </div>
    );
  }

  // Group by team and calculate efficiency stats
  const teamStats = useMemo(() => {
    const grouped = engineerMetrics.reduce((acc, engineer) => {
      const team = engineer.assignmentGroup;
      if (!acc[team]) {
        acc[team] = { engineers: [], totalContribution: 0, totalStoryPoints: 0 };
      }
      acc[team].engineers.push(engineer);
      acc[team].totalContribution += engineer.contributionScore;
      acc[team].totalStoryPoints += engineer.storyPointsCompleted;
      return acc;
    }, {} as Record<string, { engineers: EngineerMetrics[]; totalContribution: number; totalStoryPoints: number }>);

    return Object.entries(grouped)
      .map(([team, data]) => ({
        team,
        count: data.engineers.length,
        totalContribution: data.totalContribution,
        avgContributionPerEngineer: data.totalContribution / data.engineers.length,
      }))
      .sort((a, b) => b.avgContributionPerEngineer - a.avgContributionPerEngineer);
  }, [engineerMetrics]);

  // Get visible teams based on showAllTeams toggle
  const visibleTeams = useMemo(() => {
    const sortedTeams = teamStats.map(t => t.team);
    return showAllTeams ? sortedTeams : sortedTeams.slice(0, 10);
  }, [teamStats, showAllTeams]);

  // Group by assignment group and assign colors
  const teamColorMap = new Map<string, typeof TEAM_COLORS[0]>();
  const teams = teamStats.map(t => t.team);
  teams.forEach((team, index) => {
    teamColorMap.set(team, TEAM_COLORS[index % TEAM_COLORS.length]);
  });

  // Prepare data for chart - sort engineers by efficiency (contribution per story point)
  const sortedMetrics = [...engineerMetrics].sort((a, b) => {
    const efficiencyA = a.storyPointsCompleted > 0 ? a.contributionScore / a.storyPointsCompleted : 0;
    const efficiencyB = b.storyPointsCompleted > 0 ? b.contributionScore / b.storyPointsCompleted : 0;
    return efficiencyB - efficiencyA;
  });
  const chartData = sortedMetrics.map((metric, index) => ({
    x: metric.storyPointsCompleted,
    y: metric.weightedDefectScore,
    z: metric.contributionScore,
    engineer: metric.engineer,
    team: metric.assignmentGroup,
    storiesCompleted: metric.storiesCompleted,
    defectsFixed: metric.defectsFixed,
    colors: teamColorMap.get(metric.assignmentGroup) || TEAM_COLORS[0],
    isTopPerformer: index < 3,
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-4 border-2 rounded-lg shadow-xl" style={{ borderColor: data.colors.base }}>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: data.colors.base }}></div>
            <p className="font-bold text-gray-900 text-base">{data.engineer}</p>
          </div>
          <p className="text-sm text-gray-600 mb-3 italic">{getTeamDisplayName(data.team)}</p>
          <div className="space-y-2 border-t pt-3">
            <div className="flex justify-between items-center gap-4">
              <span className="text-sm text-gray-600">📊 Stories Completed:</span>
              <span className="font-semibold text-blue-600">{data.storiesCompleted}</span>
            </div>
            <div className="flex justify-between items-center gap-4">
              <span className="text-sm text-gray-600">⭐ Story Points:</span>
              <span className="font-semibold text-green-600">{data.x}</span>
            </div>
            <div className="flex justify-between items-center gap-4">
              <span className="text-sm text-gray-600">🐛 Defects Fixed:</span>
              <span className="font-semibold text-orange-600">{data.defectsFixed}</span>
            </div>
            <div className="flex justify-between items-center gap-4">
              <span className="text-sm text-gray-600">⚖️ Defect Score:</span>
              <span className="font-semibold text-purple-600">{data.y.toFixed(1)}</span>
            </div>
            <div className="flex justify-between items-center gap-4 border-t pt-2 mt-2">
              <span className="text-sm font-medium text-gray-700">🏆 Contribution:</span>
              <span className="font-bold text-lg" style={{ color: data.colors.dark }}>{data.z.toFixed(1)}</span>
            </div>
          </div>
          {data.isTopPerformer && (
            <div className="mt-2 pt-2 border-t">
              <span className="text-xs font-semibold text-yellow-600 bg-yellow-50 px-2 py-1 rounded">⭐ Top Performer</span>
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div>
      {/* Info Bar */}
      <div className="flex flex-wrap gap-3 mb-4 items-center justify-between">
        <div className="text-sm text-gray-600">
          <span className="font-medium">{chartData.length}</span> engineers across <span className="font-medium">{teams.length}</span> teams
        </div>
        {teams.length > 10 && (
          <button
            onClick={() => setShowAllTeams(!showAllTeams)}
            className="px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
          >
            {showAllTeams ? `Show Top 10 Teams` : `Show All ${teams.length} Teams`}
          </button>
        )}
      </div>

      <ResponsiveContainer width="100%" height={450}>
        <ScatterChart margin={{ top: 50, right: 30, bottom: 30, left: 30 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            type="number"
            dataKey="x"
            name="Story Points"
            label={{ value: 'Story Points Completed', position: 'insideBottom', offset: -15, style: { fontWeight: 600, fill: '#374151' } }}
            tick={{ fill: '#6b7280' }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name="Defect Score"
            label={{ value: 'Weighted Defect Score', angle: -90, position: 'insideLeft', style: { fontWeight: 600, fill: '#374151' } }}
            tick={{ fill: '#6b7280' }}
          />
          <ZAxis type="number" dataKey="z" range={[300, 2500]} name="Contribution" />
          <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
          <Legend 
            wrapperStyle={{ paddingTop: '20px', maxHeight: '80px', overflowY: 'auto' }}
            iconType="circle"
            payload={visibleTeams.map(team => ({
              value: getTeamDisplayName(team),
              type: 'circle',
              id: team,
              color: teamColorMap.get(team)?.base || '#000'
            }))}
          />
          {visibleTeams.map((team) => {
            const teamData = chartData.filter(d => d.team === team);
            if (teamData.length === 0) return null;
            
            const teamIndex = teams.indexOf(team);
            
            return (
              <Scatter
                key={team}
                name={team}
                data={teamData}
                fill={`url(#gradient-${teamIndex})`}
                shape={(props: any) => {
                  const { cx, cy, payload } = props;
                  const colors = payload.colors;
                  
                  // Scale bubble size based on contribution score
                  const minSize = 10;
                  const maxSize = 45;
                  const minScore = Math.min(...chartData.map(d => d.z));
                  const maxScore = Math.max(...chartData.map(d => d.z));
                  const scoreRange = maxScore - minScore || 1;
                  const normalizedScore = (payload.z - minScore) / scoreRange;
                  const radius = minSize + (normalizedScore * (maxSize - minSize));
                  
                  const isHovered = hoveredEngineer === payload.engineer;
                  const isTopPerformer = payload.isTopPerformer;
                  
                  return (
                    <g
                      onMouseEnter={() => setHoveredEngineer(payload.engineer)}
                      onMouseLeave={() => setHoveredEngineer(null)}
                      style={{ cursor: 'pointer' }}
                    >
                      {/* Outer glow for top performers */}
                      {isTopPerformer && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={radius + 6}
                          fill="none"
                          stroke="#FFD700"
                          strokeWidth={3}
                          opacity={isHovered ? 0.8 : 0.5}
                          className="animate-pulse"
                        />
                      )}
                      
                      {/* Main bubble */}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={radius}
                        fill={colors.base}
                        stroke={isTopPerformer ? '#FFD700' : colors.dark}
                        strokeWidth={isHovered ? 3 : isTopPerformer ? 2 : 2}
                        opacity={isHovered ? 0.9 : 0.75}
                        style={{
                          filter: isHovered ? 'drop-shadow(0 4px 8px rgba(0,0,0,0.2))' : 'none',
                          transition: 'all 0.2s ease'
                        }}
                      />
                      
                      {/* Story count label */}
                      <text
                        x={cx}
                        y={cy}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="white"
                        fontSize={radius > 20 ? 12 : 10}
                        fontWeight="bold"
                        style={{ pointerEvents: 'none' }}
                      >
                        {payload.storiesCompleted}
                      </text>
                    </g>
                  );
                }}
              />
            );
          })}
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
