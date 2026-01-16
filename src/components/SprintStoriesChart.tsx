import React, { useMemo, useState } from 'react';
import { ResponsiveContainer, ComposedChart, Line, Scatter, XAxis, YAxis, CartesianGrid, Legend, Tooltip } from 'recharts';
import { Story } from '../types';
import { getTeamDisplayName } from '../config/teamNames';

interface SprintStoriesChartProps {
  stories: Story[];
}

interface SprintPoint {
  sprintId: string; // normalized 3-digit sprint ID (e.g., "341", "350", "000")
  sprintNumber: number; // numeric value for chart axis
  assignmentGroup: string;
  storyCount: number;
}

const TEAM_COLORS = [
  '#3B82F6',  // Blue
  '#10B981',  // Emerald
  '#8B5CF6',  // Violet
  '#F59E0B',  // Amber
  '#EC4899',  // Pink
  '#14B8A6',  // Teal
  '#F97316',  // Orange
  '#EF4444',  // Red
  '#6366F1',  // Indigo
  '#84CC16',  // Lime
  '#06B6D4',  // Cyan
  '#A855F7',  // Purple
  '#F43F5E',  // Rose
  '#0EA5E9',  // Sky
  '#22C55E',  // Green
  '#EAB308',  // Yellow
  '#D946EF',  // Fuchsia
  '#64748B',  // Slate
];

export default function SprintStoriesChart({ stories }: SprintStoriesChartProps) {
  const [showAllTeams, setShowAllTeams] = useState(false);

  const { sprints, teams, allTeams, seriesData, minCount, maxCount, minSprintNumber, maxSprintNumber, sprintTicks } = useMemo(() => {
    if (!stories || stories.length === 0) {
      return {
        sprints: [] as string[],
        teams: [] as string[],
        allTeams: [] as string[],
        seriesData: {} as Record<string, SprintPoint[]>,
        minCount: 0,
        maxCount: 0,
        minSprintNumber: 0,
        maxSprintNumber: 0,
        sprintTicks: [] as number[],
      };
    }

    const sprintIdSet = new Set<string>();
    const teamSet = new Set<string>();
    const counts = new Map<string, number>(); // key = `${sprintId}__${team}`

    stories.forEach((story) => {
      // Use sprintId if available, otherwise extract from sprint name (fallback for old data)
      const sprintId = story.sprintId || (() => {
        const match = story.sprint?.match(/\d{3}/);
        return match ? match[0] : '000';
      })();
      const team = story.assignmentGroup || 'Unassigned';
      sprintIdSet.add(sprintId);
      teamSet.add(team);
      const key = `${sprintId}__${team}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });

    // Sort sprint IDs numerically, with "000" at the end
    const sortedSprintIds = Array.from(sprintIdSet).sort((a, b) => {
      if (a === '000') return 1;
      if (b === '000') return -1;
      return parseInt(a) - parseInt(b);
    });
    const sortedTeams = Array.from(teamSet).sort();

    const series: Record<string, SprintPoint[]> = {};
    sortedTeams.forEach((team) => {
      series[team] = sortedSprintIds.map((sprintId, index) => {
        // Use index for positioning instead of actual sprint number to avoid gaps
        const sprintNumber = index;
        const count = counts.get(`${sprintId}__${team}`) || 0;
        return {
          sprintId,
          sprintNumber,
          assignmentGroup: team,
          storyCount: count,
        };
      });
    });

    const allPoints: SprintPoint[] = Object.values(series).flat();
    const allCounts = allPoints.map((p) => p.storyCount);
    const globalMax = allCounts.length ? Math.max(...allCounts) : 0;
    const positiveCounts = allCounts.filter((c) => c > 0);

    // Calculate total stories per team for top 5
    const teamTotals = new Map<string, number>();
    sortedTeams.forEach(team => {
      const total = series[team].reduce((sum, point) => sum + point.storyCount, 0);
      teamTotals.set(team, total);
    });

    // Get top 5 teams by total story count
    const top5Teams = sortedTeams
      .sort((a, b) => (teamTotals.get(b) || 0) - (teamTotals.get(a) || 0))
      .slice(0, 5);

    // Create tick positions based on indices
    const sprintTicks = sortedSprintIds.map((_, index) => index);
    const minSprint = 0;
    const maxSprint = sortedSprintIds.length - 1;
    const globalMin = positiveCounts.length ? Math.min(...positiveCounts) : 0;

    return {
      sprints: sortedSprintIds,
      teams: top5Teams,
      allTeams: sortedTeams,
      seriesData: series,
      minCount: globalMin,
      maxCount: globalMax,
      minSprintNumber: minSprint,
      maxSprintNumber: maxSprint,
      sprintTicks: sprintTicks,
    };
  }, [stories]);

  if (sprints.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-500">
        No sprint/story data available
      </div>
    );
  }

  const visibleTeams = showAllTeams ? allTeams : teams;

  const minRadius = 6;
  const maxRadius = 22;
  const countRange = maxCount - minCount || 1;

  return (
    <div className="space-y-4">
      {/* Info and Toggle */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">
          Showing <span className="font-medium">{visibleTeams.length}</span> {showAllTeams ? '' : 'top '}teams across <span className="font-medium">{sprints.length}</span> sprints
          {!showAllTeams && allTeams.length > 5 && (
            <span className="ml-2 text-xs text-gray-500">(showing top 5 by story count)</span>
          )}
        </div>
        {allTeams.length > 5 && (
          <button
            onClick={() => setShowAllTeams(!showAllTeams)}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            {showAllTeams ? 'Show Top 5' : `Show All ${allTeams.length} Teams`}
          </button>
        )}
      </div>

      <ResponsiveContainer width="100%" height={420}>
        <ComposedChart margin={{ top: 30, right: 40, bottom: 40, left: 40 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            type="number"
            dataKey="sprintNumber"
            tick={{ fontSize: 11, fill: '#6b7280' }}
            tickFormatter={(value: number) => {
              // Show actual sprint ID instead of index
              return sprints[value] || '';
            }}
            domain={[minSprintNumber, maxSprintNumber]}
            ticks={sprintTicks}
            allowDecimals={false}
            height={40}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#6b7280' }}
            label={{ value: 'Stories Delivered', angle: -90, position: 'insideLeft', style: { fontSize: 12, fill: '#6b7280' } }}
            allowDecimals={false}
          />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: '#e5e7eb', strokeWidth: 1 }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;

              const p = payload[0].payload as (SprintPoint & { assignmentGroup: string });

              return (
                <div className="bg-white border border-gray-300 rounded-lg shadow-xl px-4 py-3 text-sm">
                  <div className="font-bold text-gray-900 mb-1.5 text-base">Sprint {p.sprintId}</div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-600">Team:</span>
                      <span className="font-semibold text-gray-900">{getTeamDisplayName(p.assignmentGroup)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-600">Stories:</span>
                      <span className="font-bold text-blue-600 text-lg">{p.storyCount}</span>
                    </div>
                  </div>
                </div>
              );
            }}
          />
          <Legend wrapperStyle={{ paddingTop: 16 }} />

          {visibleTeams.map((team) => {
            // Use a stable color per team, based on its index in the full teams array
            const teamIndex = teams.indexOf(team);
            const color = TEAM_COLORS[(teamIndex >= 0 ? teamIndex : 0) % TEAM_COLORS.length];
            const data = seriesData[team];
            const nonZeroData = data.filter((d) => d.storyCount > 0);

            if (nonZeroData.length === 0) return null;

            return (
              <React.Fragment key={team}>
                <Line
                  type="monotone"
                  data={nonZeroData}
                  dataKey="storyCount"
                  name={getTeamDisplayName(team)}
                  stroke={color}
                  strokeWidth={2}
                  dot={false}
                  xAxisId={0}
                />
                <Scatter
                  data={nonZeroData}
                  name={getTeamDisplayName(team)}
                  fill={color}
                  legendType="none"
                  xAxisId={0}
                  yAxisId={0}
                  dataKey="storyCount"
                  shape={(props: any) => {
                    const { cx, cy, payload } = props;
                    const count = payload.storyCount as number;

                    const normalized = (count - minCount) / countRange;
                    const radius = minRadius + normalized * (maxRadius - minRadius);

                    return (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={radius}
                        fill={color}
                        fillOpacity={0.9}
                        stroke="#111827"
                        strokeWidth={1}
                      />
                    );
                  }}
                />
              </React.Fragment>
            );
          })}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
