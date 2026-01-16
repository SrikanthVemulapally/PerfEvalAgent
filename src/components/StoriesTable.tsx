import { useState, useMemo } from 'react';
import { Story } from '../types';

interface StoriesTableProps {
  stories: Story[];
}

interface StoryDetailsModalProps {
  story: Story | null;
  onClose: () => void;
}

function StoryDetailsModal({ story, onClose }: StoryDetailsModalProps) {
  if (!story) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-4 flex justify-between items-start">
          <div className="flex-1">
            <h2 className="text-xl font-bold">{story.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Story ID</label>
                <p className="text-sm text-gray-900 mt-1 font-mono">{story.id}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Epic</label>
                <p className="text-sm text-gray-900 mt-1">{story.epic || 'N/A'}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Assignment Group</label>
                <p className="text-sm text-gray-900 mt-1">{story.assignmentGroup}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Assignee</label>
                <p className="text-sm text-gray-900 mt-1">{story.assignee}</p>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Story Points</label>
                <p className="text-2xl font-bold text-blue-600 mt-1">{story.storyPoints}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Sprint</label>
                <p className="text-sm text-gray-900 mt-1">{story.sprint}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Target Version</label>
                <p className="text-sm text-gray-900 mt-1">{story.targetVersion}</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">State</label>
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                  story.state === 'Closed' || story.state === 'Resolved' 
                    ? 'bg-green-100 text-green-800' 
                    : story.state === 'In Progress' 
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {story.state}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex justify-end border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StoriesTable({ stories }: StoriesTableProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortField, setSortField] = useState<keyof Story>('id');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeam, setSelectedTeam] = useState<string>('');
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);

  // Get unique teams and assignees
  const teams = useMemo(() => {
    const uniqueTeams = Array.from(new Set(stories.map(s => s.assignmentGroup))).sort();
    return uniqueTeams;
  }, [stories]);

  const assignees = useMemo(() => {
    const uniqueAssignees = Array.from(new Set(stories.map(s => s.assignee))).sort();
    return uniqueAssignees;
  }, [stories]);

  // Filter and sort stories
  const filteredAndSortedStories = useMemo(() => {
    let filtered = stories;

    // Apply team filter
    if (selectedTeam) {
      filtered = filtered.filter(story => story.assignmentGroup === selectedTeam);
    }

    // Apply assignee filter
    if (selectedAssignee) {
      filtered = filtered.filter(story => story.assignee === selectedAssignee);
    }

    // Apply search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(story =>
        story.title.toLowerCase().includes(search) ||
        story.epic?.toLowerCase().includes(search) ||
        story.assignee.toLowerCase().includes(search) ||
        story.assignmentGroup.toLowerCase().includes(search) ||
        story.id.toLowerCase().includes(search)
      );
    }

    // Apply sorting
    return [...filtered].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      
      if (aVal === bVal) return 0;
      
      const comparison = aVal < bVal ? -1 : 1;
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [stories, searchTerm, sortField, sortDirection]);

  // Pagination
  const totalPages = Math.ceil(filteredAndSortedStories.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const currentStories = filteredAndSortedStories.slice(startIndex, endIndex);

  const handleSort = (field: keyof Story) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const SortIcon = ({ field }: { field: keyof Story }) => {
    if (sortField !== field) {
      return (
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      );
    }
    return sortDirection === 'asc' ? (
      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Stories & Epics</h2>
          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-600">
              Showing {startIndex + 1}-{Math.min(endIndex, filteredAndSortedStories.length)} of {filteredAndSortedStories.length}
            </div>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="px-3 py-1 border border-gray-300 rounded-md text-sm"
            >
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
              <option value={100}>100 per page</option>
            </select>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Team Filter */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Filter by Team</label>
            <select
              value={selectedTeam}
              onChange={(e) => {
                setSelectedTeam(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            >
              <option value="">All Teams ({stories.length})</option>
              {teams.map(team => (
                <option key={team} value={team}>
                  {team} ({stories.filter(s => s.assignmentGroup === team).length})
                </option>
              ))}
            </select>
          </div>

          {/* Assignee Filter */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Filter by Assignee</label>
            <select
              value={selectedAssignee}
              onChange={(e) => {
                setSelectedAssignee(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            >
              <option value="">All Assignees ({stories.length})</option>
              {assignees.map(assignee => (
                <option key={assignee} value={assignee}>
                  {assignee} ({stories.filter(s => s.assignee === assignee).length})
                </option>
              ))}
            </select>
          </div>

          {/* Search */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Search</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search by title, epic, or ID..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 pl-9 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
              <svg className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Active Filters & Clear */}
        {(selectedTeam || selectedAssignee || searchTerm) && (
          <div className="flex items-center gap-2 mt-3">
            <span className="text-xs text-gray-600">Active filters:</span>
            {selectedTeam && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                Team: {selectedTeam}
                <button onClick={() => setSelectedTeam('')} className="hover:text-blue-900">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </span>
            )}
            {selectedAssignee && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                Assignee: {selectedAssignee}
                <button onClick={() => setSelectedAssignee('')} className="hover:text-blue-900">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </span>
            )}
            {searchTerm && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                Search: "{searchTerm}"
                <button onClick={() => setSearchTerm('')} className="hover:text-blue-900">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </span>
            )}
            <button
              onClick={() => {
                setSelectedTeam('');
                setSelectedAssignee('');
                setSearchTerm('');
                setCurrentPage(1);
              }}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th
                onClick={() => handleSort('id')}
                className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors w-32"
              >
                <div className="flex items-center gap-2">
                  Story ID
                  <SortIcon field="id" />
                </div>
              </th>
              <th
                onClick={() => handleSort('epic')}
                className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors w-48"
              >
                <div className="flex items-center gap-2">
                  Epic
                  <SortIcon field="epic" />
                </div>
              </th>
              <th
                onClick={() => handleSort('title')}
                className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center gap-2">
                  Title
                  <SortIcon field="title" />
                </div>
              </th>
              <th
                onClick={() => handleSort('assignmentGroup')}
                className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors w-40"
              >
                <div className="flex items-center gap-2">
                  Team
                  <SortIcon field="assignmentGroup" />
                </div>
              </th>
              <th
                onClick={() => handleSort('assignee')}
                className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors w-32"
              >
                <div className="flex items-center gap-2">
                  Assignee
                  <SortIcon field="assignee" />
                </div>
              </th>
              <th
                onClick={() => handleSort('storyPoints')}
                className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors w-20"
              >
                <div className="flex items-center gap-2">
                  Points
                  <SortIcon field="storyPoints" />
                </div>
              </th>
              <th
                onClick={() => handleSort('state')}
                className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors w-28"
              >
                <div className="flex items-center gap-2">
                  State
                  <SortIcon field="state" />
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {currentStories.map((story) => (
              <tr key={story.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 whitespace-nowrap text-sm font-mono">
                  <button
                    onClick={() => setSelectedStory(story)}
                    className="text-blue-600 hover:text-blue-800 hover:underline font-medium"
                  >
                    {story.id}
                  </button>
                </td>
                <td className="px-4 py-3 text-sm text-gray-900">
                  <div className="max-w-[12rem] truncate">{story.epic || '-'}</div>
                </td>
                <td className="px-4 py-3 text-sm text-gray-900">
                  <div className="truncate font-medium">{story.title}</div>
                </td>
                <td className="px-4 py-3 text-sm text-gray-900">
                  <div className="max-w-[10rem] truncate">{story.assignmentGroup}</div>
                </td>
                <td className="px-4 py-3 text-sm text-gray-900">
                  <div className="max-w-[8rem] truncate">{story.assignee}</div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-blue-600">
                  {story.storyPoints}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                    story.state === 'Closed' || story.state === 'Resolved' 
                      ? 'bg-green-100 text-green-800' 
                      : story.state === 'In Progress' 
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {story.state}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          
          <div className="flex items-center gap-2">
            {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 7) {
                pageNum = i + 1;
              } else if (currentPage <= 4) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 3) {
                pageNum = totalPages - 6 + i;
              } else {
                pageNum = currentPage - 3 + i;
              }

              return (
                <button
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum)}
                  className={`px-3 py-1 rounded-md text-sm font-medium ${
                    currentPage === pageNum
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}

      {/* Story Details Modal */}
      <StoryDetailsModal story={selectedStory} onClose={() => setSelectedStory(null)} />
    </div>
  );
}
