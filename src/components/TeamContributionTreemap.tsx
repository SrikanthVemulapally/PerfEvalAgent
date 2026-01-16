import { useMemo, useState } from 'react';
import { Treemap, ResponsiveContainer, Tooltip } from 'recharts';
import { EngineerMetrics } from '../types';
import { getTeamDisplayName } from '../config/teamNames';

interface TeamContributionTreemapProps {
  engineerMetrics: EngineerMetrics[];
}

// Vibrant, distinct colors for clear team identification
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

export default function TeamContributionTreemap({ engineerMetrics }: TeamContributionTreemapProps) {
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  
  const treemapData = useMemo(() => {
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

    // Sort teams by efficiency (average contribution per engineer)
    const sortedTeams = Array.from(teamMap.entries())
      .map(([team, engineers]) => {
        const totalContribution = engineers.reduce((sum, e) => sum + e.contributionScore, 0);
        const totalStoryPoints = engineers.reduce((sum, e) => sum + e.storyPointsCompleted, 0);
        const efficiency = totalStoryPoints > 0 ? totalContribution / totalStoryPoints : 0;
        
        // Sort engineers within team by efficiency
        const sortedEngineers = [...engineers].sort((a, b) => {
          const effA = a.storyPointsCompleted > 0 ? a.contributionScore / a.storyPointsCompleted : 0;
          const effB = b.storyPointsCompleted > 0 ? b.contributionScore / b.storyPointsCompleted : 0;
          return effB - effA;
        });
        
        return {
          team,
          engineers: sortedEngineers,
          totalContribution,
          efficiency,
        };
      })
      .sort((a, b) => b.efficiency - a.efficiency);

    // Build hierarchical data structure for treemap
    // Each team is a parent node containing engineer children
    const hierarchicalData = sortedTeams.map((teamData, teamIndex) => {
      const color = TEAM_COLORS[teamIndex % TEAM_COLORS.length];
      
      return {
        name: getTeamDisplayName(teamData.team),
        originalName: teamData.team,
        fill: color,
        children: teamData.engineers.map((engineer) => ({
          name: engineer.engineer,
          size: engineer.contributionScore,
          team: getTeamDisplayName(teamData.team),
          originalTeam: teamData.team,
          storyPoints: engineer.storyPointsCompleted,
          stories: engineer.storiesCompleted,
          defects: engineer.defectsFixed,
          fill: color,
        })),
      };
    });

    return hierarchicalData;
  }, [engineerMetrics]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0]?.payload;
      
      // Safety checks
      if (!data || !data.name) {
        return null;
      }
      
      return (
        <div className="bg-white p-4 rounded-xl shadow-2xl border-2 border-gray-200">
          <div className="flex items-center gap-2 mb-3">
            <div 
              className="w-4 h-4 rounded-full" 
              style={{ backgroundColor: data.fill }}
            />
            <p className="font-medium text-sm text-gray-700">{data.name}</p>
          </div>
          <p className="text-xs text-gray-500 mb-3 pb-3 border-b">{data.team}</p>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center gap-6">
              <span className="text-gray-500">Stories</span>
              <span className="font-normal text-gray-700">{data.stories || 0}</span>
            </div>
            <div className="flex justify-between items-center gap-6">
              <span className="text-gray-500">Story Points</span>
              <span className="font-normal text-gray-700">{data.storyPoints || 0}</span>
            </div>
            <div className="flex justify-between items-center gap-6">
              <span className="text-gray-500">Defects Fixed</span>
              <span className="font-normal text-gray-700">{data.defects || 0}</span>
            </div>
            <div className="flex justify-between items-center gap-6 pt-2 mt-2 border-t">
              <span className="text-gray-600 font-normal">Contribution</span>
              <span 
                className="font-medium text-base" 
                style={{ color: data.fill }}
              >
                {data.size ? data.size.toFixed(0) : '0'}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  const CustomContent = (props: any) => {
    const { x, y, width, height, name, fill, size, depth } = props;
    
    // Safety checks
    if (!name || !fill || x === undefined || y === undefined || width === undefined || height === undefined) {
      return null;
    }
    
    // Team level (depth 1) - show team box with prominent border
    if (depth === 1) {
      const isHovered = hoveredItem === name;
      const isSelected = selectedTeam === name;
      
      return (
        <g
          onMouseEnter={() => setHoveredItem(name)}
          onMouseLeave={() => setHoveredItem(null)}
          onClick={() => setSelectedTeam(selectedTeam === name ? null : name)}
          style={{ cursor: 'pointer' }}
        >
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            style={{
              fill: isSelected ? `${fill}20` : 'rgba(255, 255, 255, 0.1)',
              stroke: fill,
              strokeWidth: isHovered || isSelected ? 6 : 4,
              opacity: 1,
              transition: 'all 0.2s ease',
            }}
            rx={6}
          />
          {/* Team name label at top */}
          {width > 100 && height > 60 && (
            <text
              x={x + 10}
              y={y + 20}
              textAnchor="start"
              style={{
                fill: fill,
                fontSize: 12,
                fontWeight: 600,
                fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif",
              }}
            >
              {name}
            </text>
          )}
        </g>
      );
    }
    
    // Engineer level (depth 2) - show engineer boxes
    const isHovered = hoveredItem === name;
    
    // Only show content if box is large enough
    const showName = width > 70 && height > 45 && name;
    const showScore = width > 55 && height > 35 && size !== undefined;
    
    // Specific font sizes as requested
    const nameFontSize = Math.min(Math.max(width / 10, 8), 10);
    const scoreFontSize = Math.min(Math.max(width / 8, 10), 12);
    
    return (
      <g
        onMouseEnter={() => setHoveredItem(name)}
        onMouseLeave={() => setHoveredItem(null)}
        style={{ cursor: 'pointer' }}
      >
        {/* Rectangle with rounded corners */}
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          style={{
            fill: fill,
            stroke: isHovered ? fill : '#ffffff',
            strokeWidth: isHovered ? 3 : 2,
            opacity: isHovered ? 1 : 0.9,
            filter: isHovered ? 'brightness(1.1)' : 'none',
            transition: 'all 0.2s ease',
          }}
          rx={3}
        />
        
        {/* Engineer name */}
        {showName && name && (
          <text
            x={x + width / 2}
            y={y + height / 2 - (showScore ? 8 : 0)}
            textAnchor="middle"
            style={{
              fill: '#FFFFFF',
              fontSize: nameFontSize,
              fontWeight: 100,
              fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif",
            }}
          >
            {name.length > 16 ? name.substring(0, 13) + '...' : name}
          </text>
        )}
        
        {/* Contribution score */}
        {showScore && size !== undefined && (
          <text
            x={x + width / 2}
            y={y + height / 2 + (showName ? 9 : 0)}
            textAnchor="middle"
            style={{
              fill: '#FFFFFF',
              fontSize: scoreFontSize,
              fontWeight: 100,
              fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif",
            }}
          >
            {size.toFixed(0)}
          </text>
        )}
      </g>
    );
  };

  if (treemapData.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-500">
        No data available
      </div>
    );
  }

  // Group by team for legend
  const teamGroups = useMemo(() => {
    return treemapData.map((teamNode) => ({
      team: teamNode.name,
      color: teamNode.fill,
      count: teamNode.children.length,
      total: teamNode.children.reduce((sum, child) => sum + child.size, 0),
    }));
  }, [treemapData]);

  // Filter data if team is selected
  const displayData = selectedTeam 
    ? treemapData.filter(team => team.name === selectedTeam)
    : treemapData;

  return (
    <div className="space-y-6">
      {/* Header with Controls */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-xl font-bold text-gray-900 mb-1">Team & Engineer Contribution Treemap</h3>
          <p className="text-sm text-gray-600 mb-3">
            Box size represents total contribution score • Click team to focus • Hover for details
          </p>
          
          {/* Interactive Controls */}
          <div className="flex items-center gap-4 flex-wrap">
            {selectedTeam && (
              <button
                onClick={() => setSelectedTeam(null)}
                className="px-3 py-1.5 text-xs font-medium bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors flex items-center gap-2"
              >
                <span>✕</span>
                Clear Filter: {selectedTeam}
              </button>
            )}
            <div className="text-xs text-gray-500">
              {selectedTeam ? '1 team selected' : `${treemapData.length} teams`} • {engineerMetrics.length} engineers
            </div>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">Total Engineers</p>
          <p className="text-2xl font-bold text-gray-900">{engineerMetrics.length}</p>
        </div>
      </div>

      {/* Treemap */}
      <div className="bg-gradient-to-br from-gray-50 to-white rounded-xl border-2 border-gray-200 p-6 shadow-sm">
        <ResponsiveContainer width="100%" height={500}>
          <Treemap
            data={displayData}
            dataKey="size"
            aspectRatio={2}
            stroke="#fff"
            content={<CustomContent />}
            isAnimationActive={true}
            animationDuration={300}
          >
            <Tooltip content={<CustomTooltip />} />
          </Treemap>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 p-5">
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Teams</h4>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {teamGroups.map((group) => (
            <div
              key={group.team}
              className="flex items-center gap-3 px-4 py-3 bg-white rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all"
            >
              <div
                className="w-4 h-4 rounded-full flex-shrink-0"
                style={{ backgroundColor: group.color }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate" title={group.team}>
                  {group.team}
                </p>
                <p className="text-xs text-gray-500">
                  {group.count} engineers • {group.total.toFixed(0)} pts
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
