import { useMemo, useState } from 'react';
import { Story } from '../types';

interface StoriesViewProps {
  stories: Story[];
}

type ViewMode = 'epic' | 'table';

export default function StoriesView({ stories }: StoriesViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('epic');
  const [expandedEpics, setExpandedEpics] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [sortField, setSortField] = useState<keyof Story>('storyPoints');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Group stories by epic
  const epicGroups = useMemo(() => {
    let filteredStories = stories;

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filteredStories = filteredStories.filter(
        s => s.title.toLowerCase().includes(term) || 
             s.epic.toLowerCase().includes(term) ||
             s.assignee.toLowerCase().includes(term)
      );
    }

    // Filter by type
    if (selectedType !== 'all') {
      filteredStories = filteredStories.filter(s => s.type === selectedType);
    }

    // Group by epic
    const groups = filteredStories.reduce((acc, story) => {
      const epic = story.epic || 'Ungrouped';
      if (!acc[epic]) {
        acc[epic] = [];
      }
      acc[epic].push(story);
      return acc;
    }, {} as Record<string, Story[]>);

    // Sort stories within each epic by story points (descending)
    Object.keys(groups).forEach(epic => {
      groups[epic].sort((a, b) => (b.storyPoints || 0) - (a.storyPoints || 0));
    });

    return groups;
  }, [stories, searchTerm, selectedType]);

  // Get unique story types
  const storyTypes = useMemo(() => {
    return Array.from(new Set(stories.map(s => s.type))).sort();
  }, [stories]);

  // Get filtered and sorted stories for table view
  const sortedStories = useMemo(() => {
    let filtered = stories;

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        s => s.title.toLowerCase().includes(term) || 
             s.epic.toLowerCase().includes(term) ||
             s.assignee.toLowerCase().includes(term)
      );
    }

    // Filter by type
    if (selectedType !== 'all') {
      filtered = filtered.filter(s => s.type === selectedType);
    }

    // Sort
    return [...filtered].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      const aStr = String(aVal || '');
      const bStr = String(bVal || '');
      return sortDirection === 'asc' 
        ? aStr.localeCompare(bStr)
        : bStr.localeCompare(aStr);
    });
  }, [stories, searchTerm, selectedType, sortField, sortDirection]);

  // Calculate totals
  const totals = useMemo(() => {
    const filtered = viewMode === 'table' ? sortedStories : Object.values(epicGroups).flat();
    return {
      stories: filtered.length,
      storyPoints: filtered.reduce((sum, s) => sum + (s.storyPoints || 0), 0),
      epics: Object.keys(epicGroups).length
    };
  }, [epicGroups, sortedStories, viewMode]);

  const toggleEpic = (epic: string) => {
    setExpandedEpics(prev => {
      const next = new Set(prev);
      if (next.has(epic)) {
        next.delete(epic);
      } else {
        next.add(epic);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedEpics(new Set(Object.keys(epicGroups)));
  };

  const collapseAll = () => {
    setExpandedEpics(new Set());
  };

  // Get type badge color
  const getTypeBadgeColor = (type: string) => {
    const typeColors: Record<string, string> = {
      'Feature': 'bg-green-100 text-green-800 border-green-300',
      'Story': 'bg-blue-100 text-blue-800 border-blue-300',
      'Enhancement': 'bg-purple-100 text-purple-800 border-purple-300',
      'Defect': 'bg-red-100 text-red-800 border-red-300',
      'Bug': 'bg-red-100 text-red-800 border-red-300',
      'Task': 'bg-gray-100 text-gray-800 border-gray-300',
    };
    return typeColors[type] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  return (
    <div className="space-y-4">
      {/* Header with Stats */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-gray-900">Stories & Epics View</h2>
          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-white rounded-md border border-gray-300 overflow-hidden">
              <button
                onClick={() => setViewMode('epic')}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'epic'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                📦 Epic View
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'table'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                📊 Table View
              </button>
            </div>

            {viewMode === 'epic' && (
              <>
                <button
                  onClick={expandAll}
                  className="px-3 py-1 text-xs font-medium text-blue-600 hover:bg-blue-100 rounded transition-colors"
                >
                  Expand All
                </button>
                <button
                  onClick={collapseAll}
                  className="px-3 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded transition-colors"
                >
                  Collapse All
                </button>
              </>
            )}
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-lg p-3 shadow-sm">
            <div className="text-2xl font-bold text-blue-600">{totals.epics}</div>
            <div className="text-xs text-gray-600">Epics</div>
          </div>
          <div className="bg-white rounded-lg p-3 shadow-sm">
            <div className="text-2xl font-bold text-green-600">{totals.stories}</div>
            <div className="text-xs text-gray-600">Stories</div>
          </div>
          <div className="bg-white rounded-lg p-3 shadow-sm">
            <div className="text-2xl font-bold text-orange-600">{totals.storyPoints}</div>
            <div className="text-xs text-gray-600">Story Points</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search Stories
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by title, epic, or assignee..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Type Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Type
            </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              {storyTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content - Epic View or Table View */}
      {viewMode === 'epic' ? (
        /* Epic Groups */
        <div className="space-y-3">
          {Object.keys(epicGroups).length === 0 ? (
            <div className="bg-white rounded-lg p-8 text-center border border-gray-200">
              <p className="text-gray-500">No stories found matching your filters.</p>
            </div>
          ) : (
            Object.entries(epicGroups).map(([epic, epicStories]) => {
            const isExpanded = expandedEpics.has(epic);
            const epicPoints = epicStories.reduce((sum, s) => sum + (s.storyPoints || 0), 0);
            
            return (
              <div key={epic} className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                {/* Epic Header */}
                <button
                  onClick={() => toggleEpic(epic)}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <svg
                      className={`w-5 h-5 text-gray-500 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                    <div className="text-left">
                      <h3 className="font-semibold text-gray-900">{epic}</h3>
                      <p className="text-xs text-gray-500">
                        {epicStories.length} {epicStories.length === 1 ? 'story' : 'stories'} • {epicPoints} points
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">
                      {epicStories.length}
                    </span>
                  </div>
                </button>

                {/* Stories List */}
                {isExpanded && (
                  <div className="border-t border-gray-200">
                    <div className="divide-y divide-gray-100">
                      {epicStories.map((story) => (
                        <div key={story.id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`px-2 py-0.5 text-xs font-medium rounded border ${getTypeBadgeColor(story.type)}`}>
                                  {story.type}
                                </span>
                                {story.storyPoints > 0 && (
                                  <span className="px-2 py-0.5 bg-orange-100 text-orange-800 text-xs font-bold rounded border border-orange-300">
                                    {story.storyPoints} pts
                                  </span>
                                )}
                                <span className="text-xs text-gray-500">{story.state}</span>
                              </div>
                              <h4 className="text-sm font-medium text-gray-900 mb-1">{story.title}</h4>
                              <div className="flex items-center gap-4 text-xs text-gray-600">
                                <span className="flex items-center gap-1">
                                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                  </svg>
                                  {story.assignee}
                                </span>
                                <span className="flex items-center gap-1">
                                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                  </svg>
                                  {story.assignmentGroup}
                                </span>
                                {story.sprint && (
                                  <span className="flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                    </svg>
                                    {story.sprint}
                                  </span>
                                )}
                                {story.targetVersion && (
                                  <span className="flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                    </svg>
                                    {story.targetVersion}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      ) : (
        /* Table View */
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
          {sortedStories.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-gray-500">No stories found matching your filters.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {[
                      { key: 'type', label: 'Type', width: 'w-24' },
                      { key: 'title', label: 'Title', width: 'flex-1' },
                      { key: 'epic', label: 'Epic', width: 'w-48' },
                      { key: 'assignee', label: 'Assignee', width: 'w-40' },
                      { key: 'assignmentGroup', label: 'Team', width: 'w-40' },
                      { key: 'storyPoints', label: 'Points', width: 'w-20' },
                      { key: 'state', label: 'State', width: 'w-28' },
                    ].map(({ key, label, width }) => (
                      <th
                        key={key}
                        onClick={() => {
                          if (sortField === key) {
                            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
                          } else {
                            setSortField(key as keyof Story);
                            setSortDirection('desc');
                          }
                        }}
                        className={`${width} px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors`}
                      >
                        <div className="flex items-center gap-1">
                          {label}
                          {sortField === key && (
                            <span className="text-blue-600">
                              {sortDirection === 'asc' ? '↑' : '↓'}
                            </span>
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sortedStories.map((story) => (
                    <tr
                      key={story.id}
                      onDoubleClick={() => setSelectedStory(story)}
                      className="hover:bg-blue-50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 text-xs font-medium rounded border ${getTypeBadgeColor(story.type)}`}>
                          {story.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">{story.title}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 truncate" title={story.epic}>{story.epic}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 truncate" title={story.assignee}>{story.assignee}</td>
                      <td className="px-4 py-3 text-sm text-gray-600 truncate" title={story.assignmentGroup}>{story.assignmentGroup}</td>
                      <td className="px-4 py-3">
                        {story.storyPoints > 0 && (
                          <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs font-bold rounded">
                            {story.storyPoints}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">{story.state}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Story Details Modal */}
      {selectedStory && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedStory(null)}>
          <div className="bg-white rounded-lg shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-r from-blue-500 to-purple-500 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 text-xs font-medium rounded border-2 border-white ${getTypeBadgeColor(selectedStory.type)} bg-white`}>
                  {selectedStory.type}
                </span>
                {selectedStory.storyPoints > 0 && (
                  <span className="px-3 py-1 bg-white bg-opacity-20 text-white text-sm font-bold rounded">
                    {selectedStory.storyPoints} pts
                  </span>
                )}
              </div>
              <button
                onClick={() => setSelectedStory(null)}
                className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Title */}
              <div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{selectedStory.title}</h3>
                <p className="text-sm text-gray-500">ID: {selectedStory.id}</p>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-xs font-semibold text-gray-600 uppercase mb-1">Epic</p>
                  <p className="text-sm font-medium text-gray-900">{selectedStory.epic}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-xs font-semibold text-gray-600 uppercase mb-1">State</p>
                  <p className="text-sm font-medium text-gray-900">{selectedStory.state}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-xs font-semibold text-gray-600 uppercase mb-1">Assignee</p>
                  <p className="text-sm font-medium text-gray-900">{selectedStory.assignee}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-xs font-semibold text-gray-600 uppercase mb-1">Team</p>
                  <p className="text-sm font-medium text-gray-900">{selectedStory.assignmentGroup}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-xs font-semibold text-gray-600 uppercase mb-1">Target Version</p>
                  <p className="text-sm font-medium text-gray-900">{selectedStory.targetVersion}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-xs font-semibold text-gray-600 uppercase mb-1">Sprint</p>
                  <p className="text-sm font-medium text-gray-900">{selectedStory.sprint || 'N/A'}</p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-gray-50 px-6 py-4 flex justify-end">
              <button
                onClick={() => setSelectedStory(null)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
