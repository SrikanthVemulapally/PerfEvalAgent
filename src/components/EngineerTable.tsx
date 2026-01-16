import { useState } from 'react';
import { EngineerMetrics } from '../types';

interface EngineerTableProps {
  engineerMetrics: EngineerMetrics[];
}

type SortField = 'engineer' | 'assignmentGroup' | 'storyPointsCompleted' | 'defectsFixed' | 'contributionScore';
type SortDirection = 'asc' | 'desc';

export default function EngineerTable({ engineerMetrics }: EngineerTableProps) {
  const [sortField, setSortField] = useState<SortField>('contributionScore');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  if (engineerMetrics.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-500">
        No data available
      </div>
    );
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const sortedMetrics = [...engineerMetrics].sort((a, b) => {
    const aValue = a[sortField];
    const bValue = b[sortField];
    
    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortDirection === 'asc' 
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue);
    }
    
    return sortDirection === 'asc'
      ? (aValue as number) - (bValue as number)
      : (bValue as number) - (aValue as number);
  });

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return (
        <svg className="w-4 h-4 ml-1 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      );
    }
    
    return sortDirection === 'asc' ? (
      <svg className="w-4 h-4 ml-1 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="w-4 h-4 ml-1 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    );
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Rank
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('engineer')}
            >
              <div className="flex items-center">
                Engineer
                <SortIcon field="engineer" />
              </div>
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('assignmentGroup')}
            >
              <div className="flex items-center">
                Team
                <SortIcon field="assignmentGroup" />
              </div>
            </th>
            <th
              className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('storyPointsCompleted')}
            >
              <div className="flex items-center justify-center">
                Story Points
                <SortIcon field="storyPointsCompleted" />
              </div>
            </th>
            <th
              className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('defectsFixed')}
            >
              <div className="flex items-center justify-center">
                Defects Fixed
                <SortIcon field="defectsFixed" />
              </div>
            </th>
            <th
              className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('contributionScore')}
            >
              <div className="flex items-center justify-center">
                Score
                <SortIcon field="contributionScore" />
              </div>
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {sortedMetrics.map((metric, index) => {
            const isTopPerformer = index < 3;
            return (
              <tr
                key={metric.engineer}
                className={isTopPerformer ? 'bg-yellow-50' : ''}
              >
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {isTopPerformer && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-bold bg-yellow-400 text-yellow-900">
                      #{index + 1}
                    </span>
                  )}
                  {!isTopPerformer && <span>{index + 1}</span>}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {metric.engineer}
                  {isTopPerformer && (
                    <span className="ml-2 text-yellow-500">⭐</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                  {metric.assignmentGroup}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-700">
                  {metric.storyPointsCompleted}
                  <span className="text-xs text-gray-500 ml-1">
                    ({metric.storiesCompleted})
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-700">
                  {metric.defectsFixed}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                  <span className="font-semibold text-blue-600">
                    {metric.contributionScore.toFixed(1)}
                  </span>
                  <span className="text-xs text-gray-500 ml-1">
                    ({metric.normalizedScore.toFixed(0)}/100)
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
