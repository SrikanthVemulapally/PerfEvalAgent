import { GlobalMetrics } from '../types';

interface SummaryCardsProps {
  metrics: GlobalMetrics;
}

export default function SummaryCards({ metrics }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {/* Total Story Points */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center">
          <div className="flex-shrink-0 bg-blue-100 rounded-md p-3">
            <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Total Story Points</p>
            <p className="text-2xl font-bold text-gray-900">{metrics.totalStoryPoints}</p>
          </div>
        </div>
      </div>

      {/* Total Defects Fixed */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center">
          <div className="flex-shrink-0 bg-green-100 rounded-md p-3">
            <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Total Defects Fixed</p>
            <p className="text-2xl font-bold text-gray-900">{metrics.totalDefectsFixed}</p>
          </div>
        </div>
      </div>

      {/* Active Engineers */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center">
          <div className="flex-shrink-0 bg-purple-100 rounded-md p-3">
            <svg className="h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Active Engineers</p>
            <p className="text-2xl font-bold text-gray-900">{metrics.engineerCount}</p>
          </div>
        </div>
      </div>

      {/* Top Performer */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center">
          <div className="flex-shrink-0 bg-yellow-100 rounded-md p-3">
            <svg className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Top Performer</p>
            {metrics.topPerformer ? (
              <>
                <p className="text-lg font-bold text-gray-900 truncate">
                  {metrics.topPerformer.engineer}
                </p>
                <p className="text-xs text-gray-500">
                  {metrics.topPerformer.contributionScore.toFixed(1)} pts 
                  (Stories: {metrics.topPerformer.storyPointsCompleted}, 
                  Defects: {metrics.topPerformer.defectsFixed})
                </p>
              </>
            ) : (
              <p className="text-lg font-bold text-gray-400">N/A</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
