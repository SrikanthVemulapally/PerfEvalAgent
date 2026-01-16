import { TeamMetrics } from '../types';
import { getTeamDisplayName } from '../config/teamNames';

interface TeamHeatmapProps {
  teamMetrics: TeamMetrics[];
}

export default function TeamHeatmap({ teamMetrics }: TeamHeatmapProps) {
  if (teamMetrics.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-500">
        No data available
      </div>
    );
  }

  // Calculate max values for normalization
  const maxStoryPoints = Math.max(...teamMetrics.map(t => t.storyPointsCompleted), 1);
  const maxDefects = Math.max(...teamMetrics.map(t => t.defectsFixed), 1);
  const maxAvgScore = Math.max(...teamMetrics.map(t => t.avgContributionScore), 1);

  const getColorIntensity = (value: number, max: number) => {
    const intensity = (value / max) * 100;
    if (intensity >= 75) return 'bg-blue-600 text-white';
    if (intensity >= 50) return 'bg-blue-400 text-white';
    if (intensity >= 25) return 'bg-blue-200 text-gray-900';
    return 'bg-blue-50 text-gray-900';
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Team
            </th>
            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
              Engineers
            </th>
            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
              Story Points
            </th>
            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
              Defects Fixed
            </th>
            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
              Avg Score
            </th>
            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
              Total Score
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {teamMetrics.map((team) => (
            <tr
              key={team.team}
              className="hover:bg-gray-50 transition-colors"
            >
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900" title={team.team}>
                {getTeamDisplayName(team.team)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                  {team.engineerCount}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                <span className={`inline-flex items-center px-3 py-1 rounded-md text-sm font-medium ${getColorIntensity(team.storyPointsCompleted, maxStoryPoints)}`}>
                  {team.storyPointsCompleted}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                <span className={`inline-flex items-center px-3 py-1 rounded-md text-sm font-medium ${getColorIntensity(team.defectsFixed, maxDefects)}`}>
                  {team.defectsFixed}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                <span className={`inline-flex items-center px-3 py-1 rounded-md text-sm font-medium ${getColorIntensity(team.avgContributionScore, maxAvgScore)}`}>
                  {team.avgContributionScore.toFixed(1)}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-700">
                {team.totalScore.toFixed(1)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-gray-500 text-center">
        Use the filter sidebar to filter by team
      </p>
    </div>
  );
}
