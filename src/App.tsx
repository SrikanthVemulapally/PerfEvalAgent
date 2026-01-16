import { useState, useEffect, useMemo } from 'react';
import { Story, Defect, EngineerMetrics, TeamMetrics, Filters, FilterOptions, GlobalMetrics, ReleaseSummary } from './types';
import { ApiService } from './services/apiService';
import { filterData, calculateEngineerMetrics, calculateTeamMetrics, calculateGlobalMetrics } from './utils/metricsCalculator';
import {
  DashboardHeader,
  EmptyState,
  ImportModal,
  SettingsModal,
  FilterSidebar,
  EnhancedSummaryCards,
  EngineerBubbleChart,
  TeamHeatmap,
  EngineerTable,
  ReleaseSummaryPanel,
  TabNavigation,
  ProjectProgressDashboard,
  PerformanceReviewDashboard,
  TeamPerformanceDashboardGrid,
  SprintStoriesChart,
  TeamHierarchyChart,
  TeamContributionTreemap,
  HallOfFame,
  LoginPage,
} from './components';
import TeamBubbleChart from './components/TeamBubbleChart';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [stories, setStories] = useState<Story[]>([]);
  const [defects, setDefects] = useState<Defect[]>([]);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    targetVersion: [],
    sprint: [],
    assignmentGroup: [],
    searchTerm: '',
  });
  const [releaseSummary, setReleaseSummary] = useState<ReleaseSummary | null>(null);
  const [lastImportDate, setLastImportDate] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState<string>('performance');
  const [performanceOverviewTab, setPerformanceOverviewTab] = useState<'engineer' | 'team' | 'treemap' | 'sprint' | 'hierarchy'>('engineer');
  const [importError, setImportError] = useState<string | null>(null);

  // Derive filter options from uploaded data
  const filterOptions: FilterOptions = useMemo(() => {
    const targetVersions = Array.from(new Set([...stories.map(s => s.targetVersion), ...defects.map(d => d.targetVersion)])).filter(Boolean);
    
    // Use sprintId for filtering - normalized 3-digit sprint numbers
    // Fallback: if sprintId is missing (old data), extract from sprint name
    const sprintIds = Array.from(new Set(stories.map(s => {
      if (s.sprintId) return s.sprintId;
      // Fallback for old data: extract 3-digit number from sprint name
      const match = s.sprint?.match(/\d{3}/);
      return match ? match[0] : '000';
    }))).filter(Boolean);
    
    const assignmentGroups = Array.from(new Set([...stories.map(s => s.assignmentGroup), ...defects.map(d => d.assignmentGroup)])).filter(Boolean);
    const engineers = Array.from(new Set([...stories.map(s => s.assignee), ...defects.map(d => d.assignee)])).filter(Boolean);

    return {
      targetVersions: targetVersions.sort(),
      // Sort sprint IDs numerically, with "000" at the end
      sprints: sprintIds.sort((a, b) => {
        if (a === '000') return 1;
        if (b === '000') return -1;
        return parseInt(a) - parseInt(b);
      }),
      assignmentGroups: assignmentGroups.sort(),
      engineers: engineers.sort(),
    };
  }, [stories, defects]);

  // Apply filters and calculate metrics
  const { filteredStories, filteredDefects } = useMemo(() => {
    return filterData(stories, defects, filters);
  }, [stories, defects, filters]);

  const engineerMetrics: EngineerMetrics[] = useMemo(() => {
    return calculateEngineerMetrics(filteredStories, filteredDefects);
  }, [filteredStories, filteredDefects]);

  const teamMetrics: TeamMetrics[] = useMemo(() => {
    return calculateTeamMetrics(calculateEngineerMetrics(filteredStories, filteredDefects));
  }, [filteredStories, filteredDefects]);

  const globalMetrics: GlobalMetrics = useMemo(() => {
    return calculateGlobalMetrics(engineerMetrics);
  }, [engineerMetrics]);

  // Check login status on mount
  useEffect(() => {
    const loginStatus = localStorage.getItem('isLoggedIn');
    if (loginStatus === 'true') {
      setIsLoggedIn(true);
    }
  }, []);

  // Load data from backend database on mount (only if logged in)
  useEffect(() => {
    if (!isLoggedIn) return;

    const loadDataFromBackend = async () => {
      try {
        const data = await ApiService.getAllData();
        setStories(data.stories);
        setDefects(data.defects);
      } catch (error) {
        console.error('Failed to load data from backend:', error);
      }
    };

    loadDataFromBackend();
  }, [isLoggedIn]);

  const handleImportComplete = async (importedStories: Story[], importedDefects: Defect[]) => {
    try {
      setImportError(null); // Clear previous errors
      
      // If both arrays are empty, this is a clear operation
      if (importedStories.length === 0 && importedDefects.length === 0) {
        console.log('Clearing all data...');
        setStories([]);
        setDefects([]);
        setLastImportDate(new Date());
        return;
      }
      
      // Merge with existing data, avoiding duplicates
      const mergedStories = [...stories];
      const mergedDefects = [...defects];
      
      // Track existing story IDs to avoid duplicates
      const existingStoryIds = new Set(stories.map(s => s.id));
      const existingDefectIds = new Set(defects.map(d => d.id));
      
      // Add new stories (skip duplicates)
      let newStoriesCount = 0;
      importedStories.forEach(story => {
        if (!existingStoryIds.has(story.id)) {
          mergedStories.push(story);
          newStoriesCount++;
        }
      });
      
      // Add new defects (skip duplicates)
      let newDefectsCount = 0;
      importedDefects.forEach(defect => {
        if (!existingDefectIds.has(defect.id)) {
          mergedDefects.push(defect);
          newDefectsCount++;
        }
      });
      
      console.log(`Import complete: Added ${newStoriesCount} new stories and ${newDefectsCount} new defects`);
      console.log(`Skipped ${importedStories.length - newStoriesCount} duplicate stories and ${importedDefects.length - newDefectsCount} duplicate defects`);
      
      // Save merged data to backend database via API
      console.log('Saving data to backend database...');
      const result = await ApiService.importData(mergedStories, mergedDefects);
      console.log('Backend save result:', result);
      
      // Update state with merged data
      setStories(mergedStories);
      setDefects(mergedDefects);
      setLastImportDate(new Date());
      
      alert(`✅ Successfully imported ${newStoriesCount} stories and ${newDefectsCount} defects to database!`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      console.error('Failed to save data to backend:', error);
      setImportError(errorMessage);
      alert(`❌ Failed to import data to database:\n\n${errorMessage}\n\nPlease check the browser console (F12) for more details.`);
    }
  };

  const handleFiltersChange = (newFilters: Filters) => {
    setFilters(newFilters);
  };

  const handleReleaseSummaryGenerated = (summary: ReleaseSummary | null) => {
    setReleaseSummary(summary);
  };

  const handleLogin = () => {
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('loginTimestamp');
    setIsLoggedIn(false);
  };

  const hasData = stories.length > 0 && defects.length > 0;

  // Show login page if not logged in
  if (!isLoggedIn) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <DashboardHeader
        onImport={() => setShowImportModal(true)}
        onSettings={() => setShowSettingsModal(true)}
        onLogout={handleLogout}
        hasData={hasData}
        lastImportDate={lastImportDate}
      />

      {/* Modals */}
      <ImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportComplete={handleImportComplete}
      />
      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        actualTeamNames={filterOptions.assignmentGroups}
      />

      {/* Tab Navigation */}
      {hasData && (
        <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />
      )}

      {/* Main Content with Sidebar Layout */}
      {!hasData ? (
        <EmptyState onImport={() => setShowImportModal(true)} />
      ) : (
        <div className="flex">
          {/* Filter Sidebar - Always visible when data exists */}
          <FilterSidebar
            filters={filters}
            options={filterOptions}
            onChange={handleFiltersChange}
            stories={stories}
          />

          {/* Main Content Area */}
          <div className="flex-1">
            {activeTab === 'progress' ? (
              <ProjectProgressDashboard stories={stories} filteredStories={filteredStories} />
            ) : activeTab === 'release' ? (
              <main className="pt-6 px-4 sm:px-6 lg:px-8 pb-8 bg-gray-50 min-h-screen">
                <div className="max-w-7xl mx-auto">
                  <ReleaseSummaryPanel
                    availableTargetVersions={filterOptions.targetVersions}
                    stories={stories}
                    defects={defects}
                    summary={releaseSummary}
                    onSummaryGenerated={handleReleaseSummaryGenerated}
                    globalFilters={filters}
                  />
                </div>
              </main>
            ) : activeTab === 'reviews' ? (
              <PerformanceReviewDashboard 
                engineerMetrics={engineerMetrics} 
                stories={stories}
                defects={defects}
              />
            ) : activeTab === 'teamperformance' ? (
              <TeamPerformanceDashboardGrid 
                teamMetrics={teamMetrics}
                stories={stories}
                defects={defects}
              />
            ) : activeTab === 'halloffame' ? (
              <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <HallOfFame 
                  stories={filteredStories}
                  engineerMetrics={engineerMetrics}
                  defects={defects}
                  activeFilters={filters}
                />
              </main>
            ) : (
              <main className="pt-6 px-4 sm:px-6 lg:px-8 pb-8">
                <div className="max-w-7xl mx-auto space-y-8">
                  {/* Enhanced Summary Cards */}
                  <EnhancedSummaryCards
                    metrics={globalMetrics}
                    engineerMetrics={engineerMetrics}
                    teamMetrics={teamMetrics}
                  />

                  {/* Performance Overview with Tabs */}
                  <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                {/* Tabs */}
                <div className="border-b border-gray-200 px-6 pt-6">
                  <nav className="-mb-px flex space-x-6 overflow-x-auto">
                    <button
                      onClick={() => setPerformanceOverviewTab('engineer')}
                      className={`${
                        performanceOverviewTab === 'engineer'
                          ? 'border-blue-500 text-blue-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      } whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
                    >
                      <span className="w-1 h-6 bg-blue-500 rounded-full"></span>
                      Engineer Performance Overview
                    </button>
                    <button
                      onClick={() => setPerformanceOverviewTab('team')}
                      className={`${
                        performanceOverviewTab === 'team'
                          ? 'border-green-500 text-green-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      } whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
                    >
                      <span className="w-1 h-6 bg-green-500 rounded-full"></span>
                      Team Performance Overview
                    </button>
                    <button
                      onClick={() => setPerformanceOverviewTab('treemap')}
                      className={`${
                        performanceOverviewTab === 'treemap'
                          ? 'border-teal-500 text-teal-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      } whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
                    >
                      <span>🗺️</span>
                      Contribution Treemap
                    </button>
                    <button
                      onClick={() => setPerformanceOverviewTab('sprint')}
                      className={`${
                        performanceOverviewTab === 'sprint'
                          ? 'border-indigo-500 text-indigo-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      } whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
                    >
                      <span>📊</span>
                      Sprint Story Flow
                    </button>
                    <button
                      onClick={() => setPerformanceOverviewTab('hierarchy')}
                      className={`${
                        performanceOverviewTab === 'hierarchy'
                          ? 'border-purple-500 text-purple-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      } whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center gap-2`}
                    >
                      <span>📊</span>
                      Team Hierarchy
                    </button>
                  </nav>
                </div>

                {/* Tab Content */}
                <div className="p-6">
                  {performanceOverviewTab === 'engineer' && (
                    <EngineerBubbleChart engineerMetrics={engineerMetrics} />
                  )}
                  {performanceOverviewTab === 'team' && (
                    <TeamBubbleChart engineerMetrics={engineerMetrics} />
                  )}
                  {performanceOverviewTab === 'treemap' && (
                    <TeamContributionTreemap engineerMetrics={engineerMetrics} />
                  )}
                  {performanceOverviewTab === 'sprint' && (
                    <SprintStoriesChart stories={filteredStories} />
                  )}
                  {performanceOverviewTab === 'hierarchy' && (
                    <TeamHierarchyChart engineerMetrics={engineerMetrics} />
                  )}
                </div>
              </div>

              {/* Team Heatmap */}
              <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="w-1 h-6 bg-purple-500 rounded-full"></span>
                  Team Performance Heatmap
                </h2>
                <TeamHeatmap teamMetrics={teamMetrics} />
              </div>

                  {/* Engineer Table */}
                  <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <span className="w-1 h-6 bg-green-500 rounded-full"></span>
                      Engineer Contributions
                    </h2>
                    <EngineerTable engineerMetrics={engineerMetrics} />
                  </div>
                </div>
              </main>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
