import { useState, useMemo, useEffect } from 'react';
import { Filters, FilterOptions, Story } from '../types';
import { getTeamDisplayName } from '../config/teamNames';
import { useTeamSelection } from '../contexts/TeamSelectionContext';

interface FilterSidebarProps {
  filters: Filters;
  options: FilterOptions;
  onChange: (filters: Filters) => void;
  stories?: Story[];
}

export default function FilterSidebar({ filters, options, onChange, stories = [] }: FilterSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [teamSearch, setTeamSearch] = useState('');
  const { selectedTeams, setSelectedTeams } = useTeamSelection();

  // Sync centralized team selection with filters on mount
  useEffect(() => {
    if (selectedTeams.length > 0 && filters.assignmentGroup.length === 0) {
      onChange({ ...filters, assignmentGroup: selectedTeams });
    }
  }, []);

  // Sync filters to centralized state when they change
  useEffect(() => {
    if (JSON.stringify(filters.assignmentGroup) !== JSON.stringify(selectedTeams)) {
      setSelectedTeams(filters.assignmentGroup);
    }
  }, [filters.assignmentGroup]);

  // Calculate engineer count per team
  const teamEngineerCounts = useMemo(() => {
    const engineersByTeam: Record<string, Set<string>> = {};
    
    stories.forEach(story => {
      const team = story.assignmentGroup;
      const engineer = story.assignee;
      if (team && engineer) {
        if (!engineersByTeam[team]) {
          engineersByTeam[team] = new Set();
        }
        engineersByTeam[team].add(engineer);
      }
    });
    
    // Convert Sets to counts
    const counts: Record<string, number> = {};
    Object.keys(engineersByTeam).forEach(team => {
      counts[team] = engineersByTeam[team].size;
    });
    
    return counts;
  }, [stories]);

  const handleMultiSelectChange = (field: keyof Filters, value: string) => {
    const currentValues = filters[field] as string[];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    
    onChange({ ...filters, [field]: newValues });
  };

  const clearAllFilters = () => {
    setSelectedTeams([]);
    onChange({
      targetVersion: [],
      sprint: [],
      assignmentGroup: [],
      searchTerm: '',
    });
  };

  const hasActiveFilters = 
    filters.targetVersion.length > 0 ||
    filters.sprint.length > 0 ||
    filters.assignmentGroup.length > 0 ||
    filters.searchTerm.length > 0;

  return (
    <>
      {/* Toggle Button - Positioned outside sidebar */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed top-24 z-50 bg-white rounded-r-lg shadow-lg p-3 hover:bg-gray-50 transition-all ${
          isOpen ? 'left-80' : 'left-0'
        }`}
        title={isOpen ? 'Hide Filters' : 'Show Filters'}
      >
        <svg
          className={`w-5 h-5 text-gray-600 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Sidebar - Overlay mode */}
      <div
        className={`fixed left-0 top-20 bottom-0 w-80 bg-white border-r border-gray-200 shadow-2xl transform transition-transform duration-300 ease-in-out z-40 overflow-y-auto ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              <h2 className="text-lg font-semibold text-gray-900">Filters</h2>
            </div>
            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                Clear All
              </button>
            )}
          </div>

          {/* Team (Assignment Group) - PRIMARY FILTER */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Team
              {filters.assignmentGroup.length > 0 && (
                <span className="ml-2 text-xs text-blue-600">({filters.assignmentGroup.length})</span>
              )}
            </label>
            {/* Team Search */}
            <div className="mb-2">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search teams..."
                  value={teamSearch}
                  onChange={(e) => setTeamSearch(e.target.value)}
                  className="w-full px-3 py-2 pl-9 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <svg className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3">
              {options.assignmentGroups
                .filter(group => {
                  if (!teamSearch) return true;
                  const displayName = getTeamDisplayName(group).toLowerCase();
                  return displayName.includes(teamSearch.toLowerCase());
                })
                .map((group) => {
                const engineerCount = teamEngineerCounts[group] || 0;
                return (
                  <label key={group} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 rounded">
                    <input
                      type="checkbox"
                      checked={filters.assignmentGroup.includes(group)}
                      onChange={() => handleMultiSelectChange('assignmentGroup', group)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700 truncate flex-1" title={group}>
                      {getTeamDisplayName(group)}
                      {engineerCount > 0 && (
                        <span className="ml-1 text-xs text-gray-500">({engineerCount})</span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Target Version - SECONDARY FILTER */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Target Version
              {filters.targetVersion.length > 0 && (
                <span className="ml-2 text-xs text-blue-600">({filters.targetVersion.length})</span>
              )}
            </label>
            <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3">
              {options.targetVersions.map((version) => (
                <label key={version} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 rounded">
                  <input
                    type="checkbox"
                    checked={filters.targetVersion.includes(version)}
                    onChange={() => handleMultiSelectChange('targetVersion', version)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 truncate">{version}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Sprint - TERTIARY FILTER */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Sprint
              {filters.sprint.length > 0 && (
                <span className="ml-2 text-xs text-blue-600">({filters.sprint.length})</span>
              )}
            </label>
            <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3">
              {options.sprints.map((sprintId) => (
                <label key={sprintId} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 rounded">
                  <input
                    type="checkbox"
                    checked={filters.sprint.includes(sprintId)}
                    onChange={() => handleMultiSelectChange('sprint', sprintId)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 font-mono">
                    {sprintId === '000' ? '000 (Other)' : sprintId}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Active Filters Summary */}
          {hasActiveFilters && (
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-xs font-medium text-blue-900">Active Filters</span>
              </div>
              <div className="text-xs text-blue-700 space-y-1">
                {filters.assignmentGroup.length > 0 && (
                  <div>• {filters.assignmentGroup.length} team(s)</div>
                )}
                {filters.targetVersion.length > 0 && (
                  <div>• {filters.targetVersion.length} version(s)</div>
                )}
                {filters.sprint.length > 0 && (
                  <div>• {filters.sprint.length} sprint(s)</div>
                )}
                {filters.searchTerm && (
                  <div>• Search: "{filters.searchTerm}"</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Overlay - Show on all screen sizes when sidebar is open */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-20 z-30"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
