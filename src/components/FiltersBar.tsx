import { Filters, FilterOptions } from '../types';

interface FiltersBarProps {
  filters: Filters;
  options: FilterOptions;
  onChange: (filters: Filters) => void;
}

export default function FiltersBar({ filters, options, onChange }: FiltersBarProps) {
  const handleTargetVersionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
    onChange({ ...filters, targetVersion: selectedOptions });
  };

  const handleSprintChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
    onChange({ ...filters, sprint: selectedOptions });
  };

  const handleAssignmentGroupChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
    onChange({ ...filters, assignmentGroup: selectedOptions });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ ...filters, searchTerm: e.target.value });
  };

  const handleClearFilters = () => {
    onChange({
      targetVersion: [],
      sprint: [],
      assignmentGroup: [],
      searchTerm: '',
    });
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Step 2: Filter Data</h2>
        <button
          onClick={handleClearFilters}
          className="text-sm text-blue-600 hover:text-blue-800 font-medium"
        >
          Clear All Filters
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Target Version */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Target Version
          </label>
          <select
            multiple
            value={filters.targetVersion}
            onChange={handleTargetVersionChange}
            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
            size={3}
          >
            {options.targetVersions.map((version) => (
              <option key={version} value={version}>
                {version}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-gray-500">Hold Ctrl/Cmd to select multiple</p>
        </div>

        {/* Sprint */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Sprint
          </label>
          <select
            multiple
            value={filters.sprint}
            onChange={handleSprintChange}
            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
            size={3}
          >
            {options.sprints.map((sprint) => (
              <option key={sprint} value={sprint}>
                {sprint}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-gray-500">Hold Ctrl/Cmd to select multiple</p>
        </div>

        {/* Assignment Group */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Assignment Group
          </label>
          <select
            multiple
            value={filters.assignmentGroup}
            onChange={handleAssignmentGroupChange}
            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
            size={3}
          >
            {options.assignmentGroups.map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-gray-500">Hold Ctrl/Cmd to select multiple</p>
        </div>

        {/* Search Engineer */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Search Engineer
          </label>
          <input
            type="text"
            value={filters.searchTerm}
            onChange={handleSearchChange}
            placeholder="Type engineer name..."
            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
          />
          <p className="mt-1 text-xs text-gray-500">Filter by engineer name</p>
        </div>
      </div>
    </div>
  );
}
