import { GlobalMetrics, EngineerMetrics, TeamMetrics } from '../types';

interface EnhancedSummaryCardsProps {
  metrics: GlobalMetrics;
  engineerMetrics: EngineerMetrics[];
  teamMetrics: TeamMetrics[];
}

export default function EnhancedSummaryCards({ metrics, engineerMetrics, teamMetrics }: EnhancedSummaryCardsProps) {
  // Calculate additional KPIs
  const avgStoryPointsPerEngineer = metrics.engineerCount > 0
    ? (metrics.totalStoryPoints / metrics.engineerCount).toFixed(1)
    : '0';

  const avgDefectsPerEngineer = metrics.engineerCount > 0
    ? (metrics.totalDefectsFixed / metrics.engineerCount).toFixed(1)
    : '0';

  const totalContribution = engineerMetrics.reduce((sum, e) => sum + e.contributionScore, 0);
  const avgContribution = engineerMetrics.length > 0
    ? (totalContribution / engineerMetrics.length).toFixed(1)
    : '0';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {/* Total Delivery */}
      <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border border-blue-100">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Total Delivery</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{metrics.totalStoryPoints}</p>
            <p className="text-xs text-gray-500 mt-1">Story Points Completed</p>
          </div>
          <div className="bg-blue-500 rounded-xl p-3 shadow-md">
            <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
        </div>
        <div className="mt-4 flex items-center text-sm">
          <span className="text-gray-600">Avg per engineer:</span>
          <span className="ml-2 font-semibold text-blue-600">{avgStoryPointsPerEngineer}</span>
        </div>
      </div>

      {/* Quality Metrics */}
      <div className="bg-gradient-to-br from-green-50 to-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border border-green-100">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Quality Fixes</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{metrics.totalDefectsFixed}</p>
            <p className="text-xs text-gray-500 mt-1">Defects Resolved</p>
          </div>
          <div className="bg-green-500 rounded-xl p-3 shadow-md">
            <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
        <div className="mt-4 flex items-center text-sm">
          <span className="text-gray-600">Avg per engineer:</span>
          <span className="ml-2 font-semibold text-green-600">{avgDefectsPerEngineer}</span>
        </div>
      </div>

      {/* Team Performance */}
      <div className="bg-gradient-to-br from-purple-50 to-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border border-purple-100">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Active Teams</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{teamMetrics.length}</p>
            <p className="text-xs text-gray-500 mt-1">{metrics.engineerCount} Engineers</p>
          </div>
          <div className="bg-purple-500 rounded-xl p-3 shadow-md">
            <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Top Performer */}
      <div className="bg-gradient-to-br from-yellow-50 to-white rounded-xl shadow-md hover:shadow-lg transition-shadow p-6 border border-yellow-100">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-600">Top Performer</p>
            {metrics.topPerformer ? (
              <>
                <p className="text-xl font-bold text-gray-900 mt-2 truncate">
                  {metrics.topPerformer.engineer}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Score: {metrics.topPerformer.normalizedScore.toFixed(1)}/100
                </p>
              </>
            ) : (
              <p className="text-xl font-bold text-gray-400 mt-2">N/A</p>
            )}
          </div>
          <div className="bg-yellow-500 rounded-xl p-3 shadow-md">
            <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
          </div>
        </div>
        <div className="mt-4 flex items-center text-sm">
          <span className="text-gray-600">Avg across all:</span>
          <span className="ml-2 font-semibold text-yellow-600">{avgContribution}</span>
        </div>
      </div>
    </div>
  );
}
