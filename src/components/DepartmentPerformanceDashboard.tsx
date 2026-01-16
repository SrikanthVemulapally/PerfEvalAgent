import { useState, useMemo, useEffect } from 'react';
import { TeamMetrics } from '../types';

interface Department {
  id: number;
  name: string;
  color: string;
  teams: string[];
}

interface DepartmentMetrics {
  department: string;
  color: string;
  teamCount: number;
  storiesCompleted: number;
  defectsFixed: number;
  storyPointsCompleted: number;
  avgContributionScore: number;
  totalScore: number;
}

interface DepartmentPerformanceDashboardProps {
  teamMetrics: TeamMetrics[];
}

export default function DepartmentPerformanceDashboard({
  teamMetrics,
}: DepartmentPerformanceDashboardProps) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<keyof DepartmentMetrics>('totalScore');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    try {
      const res = await fetch('/api/departments');
      const data = await res.json();
      setDepartments(data);
    } catch (error) {
      console.error('Failed to load departments:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate department metrics
  const departmentMetrics = useMemo(() => {
    return departments.map(dept => {
      const deptTeams = teamMetrics.filter(tm => dept.teams.includes(tm.team));
      
      const storiesCompleted = deptTeams.reduce((sum, t) => sum + t.storiesCompleted, 0);
      const defectsFixed = deptTeams.reduce((sum, t) => sum + t.defectsFixed, 0);
      const storyPointsCompleted = deptTeams.reduce((sum, t) => sum + t.storyPointsCompleted, 0);
      const avgContributionScore = deptTeams.length > 0 
        ? deptTeams.reduce((sum, t) => sum + t.avgContributionScore, 0) / deptTeams.length 
        : 0;
      const totalScore = deptTeams.reduce((sum, t) => sum + t.totalScore, 0);

      return {
        department: dept.name,
        color: dept.color,
        teamCount: dept.teams.length,
        storiesCompleted,
        defectsFixed,
        storyPointsCompleted,
        avgContributionScore,
        totalScore,
      };
    });
  }, [departments, teamMetrics]);

  // Sort department metrics
  const sortedDepartments = useMemo(() => {
    const sorted = [...departmentMetrics];
    sorted.sort((a, b) => {
      if (sortBy === 'department') {
        const comparison = a.department.localeCompare(b.department);
        return sortOrder === 'asc' ? comparison : -comparison;
      }
      const aValue = a[sortBy];
      const bValue = b[sortBy];
      const comparison = aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    return sorted;
  }, [departmentMetrics, sortBy, sortOrder]);

  const handleSort = (column: keyof DepartmentMetrics) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading departments...</div>
      </div>
    );
  }

  if (departments.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center">
        <div className="text-6xl mb-4">🏢</div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">No Departments Configured</h3>
        <p className="text-gray-600 mb-4">
          Create departments and assign teams in Settings to see department-level performance metrics.
        </p>
        <button
          onClick={() => {
            // Trigger settings modal - you'll need to pass this from parent
            const event = new CustomEvent('openSettings', { detail: { tab: 'departments' } });
            window.dispatchEvent(event);
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Go to Settings
        </button>
      </div>
    );
  }

  const SortIcon = ({ column }: { column: keyof DepartmentMetrics }) => {
    if (sortBy !== column) {
      return <span className="text-gray-400">⇅</span>;
    }
    return <span>{sortOrder === 'asc' ? '↑' : '↓'}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Department Performance</h2>
          <p className="text-sm text-gray-600 mt-1">
            Aggregated metrics across {departments.length} departments
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600">Total Departments</div>
          <div className="text-3xl font-bold text-blue-600">{departments.length}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600">Total Teams</div>
          <div className="text-3xl font-bold text-green-600">
            {departments.reduce((sum, d) => sum + d.teams.length, 0)}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600">Total Stories</div>
          <div className="text-3xl font-bold text-purple-600">
            {departmentMetrics.reduce((sum, d) => sum + d.storiesCompleted, 0)}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600">Total Story Points</div>
          <div className="text-3xl font-bold text-orange-600">
            {departmentMetrics.reduce((sum, d) => sum + d.storyPointsCompleted, 0)}
          </div>
        </div>
      </div>

      {/* Department Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th
                  onClick={() => handleSort('department')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Department <SortIcon column="department" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('teamCount')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Teams <SortIcon column="teamCount" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('storiesCompleted')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Stories <SortIcon column="storiesCompleted" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('defectsFixed')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Defects <SortIcon column="defectsFixed" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('storyPointsCompleted')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Story Points <SortIcon column="storyPointsCompleted" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('avgContributionScore')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Avg Score <SortIcon column="avgContributionScore" />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('totalScore')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center gap-2">
                    Total Score <SortIcon column="totalScore" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sortedDepartments.map((dept) => (
                <tr key={dept.department} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: dept.color }}
                      />
                      <span className="text-sm font-medium text-gray-900">{dept.department}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {dept.teamCount}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {dept.storiesCompleted}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {dept.defectsFixed}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {dept.storyPointsCompleted}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {dept.avgContributionScore.toFixed(1)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                      {dept.totalScore.toFixed(1)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
