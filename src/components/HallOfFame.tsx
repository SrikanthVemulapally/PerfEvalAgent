import { useMemo, useState, useEffect } from 'react';
import { Story, EngineerMetrics, Filters, Defect } from '../types';
import { getTeamDisplayName } from '../config/teamNames';

interface HallOfFameProps {
  stories: Story[];
  engineerMetrics: EngineerMetrics[];
  defects?: Defect[];
  activeFilters?: Filters;
}

interface SprintAward {
  sprintId: string;
  sprintName: string;
  topContributor: {
    engineer: string;
    team: string;
    score: number;
    storyPoints: number;
    stories: number;
  };
  topStoryPoints: {
    engineer: string;
    team: string;
    points: number;
    stories: number;
  };
  topDefectFixer: {
    engineer: string;
    team: string;
    defects: number;
  };
  topTeam: {
    team: string;
    totalScore: number;
    engineers: number;
  };
}

export default function HallOfFame({ stories, engineerMetrics, defects = [], activeFilters }: HallOfFameProps) {
  const [selectedSprint, setSelectedSprint] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  const sprintAwards = useMemo(() => {
    if (stories.length === 0) return [];

    // Group stories by sprint
    const sprintMap = new Map<string, Story[]>();
    stories.forEach(story => {
      const sprintId = story.sprintId || '000';
      if (!sprintMap.has(sprintId)) {
        sprintMap.set(sprintId, []);
      }
      sprintMap.get(sprintId)!.push(story);
    });

    // Calculate awards for each sprint
    const awards: SprintAward[] = [];
    
    sprintMap.forEach((sprintStories, sprintId) => {
      // Calculate engineer metrics for this sprint
      const engineerStats = new Map<string, {
        engineer: string;
        team: string;
        score: number;
        storyPoints: number;
        stories: number;
        defects: number;
      }>();

      sprintStories.forEach(story => {
        const engineer = story.assignee || 'Unassigned';
        const team = story.assignmentGroup || 'Unassigned';
        
        if (!engineerStats.has(engineer)) {
          engineerStats.set(engineer, {
            engineer,
            team,
            score: 0,
            storyPoints: 0,
            stories: 0,
            defects: 0,
          });
        }

        const stats = engineerStats.get(engineer)!;
        const points = story.storyPoints || 0;
        stats.storyPoints += points;
        stats.stories += 1;
        stats.score += points * 10; // Simple scoring
      });

      // Calculate defects fixed from actual defects data
      defects.forEach(defect => {
        const engineer = defect.assignee || 'Unassigned';
        // Match defects to sprint by checking if defect's sprint matches
        // For now, we'll count all defects for engineers in this sprint
        if (engineerStats.has(engineer)) {
          engineerStats.get(engineer)!.defects += 1;
        }
      });

      // Find top performers
      const engineers = Array.from(engineerStats.values());
      
      const topContributor = engineers.reduce((max, eng) => 
        eng.score > max.score ? eng : max, engineers[0]);
      
      const topStoryPoints = engineers.reduce((max, eng) => 
        eng.storyPoints > max.storyPoints ? eng : max, engineers[0]);
      
      const topDefectFixer = engineers.reduce((max, eng) => 
        eng.defects > max.defects ? eng : max, engineers[0]);

      // Calculate team stats
      const teamStats = new Map<string, { score: number; engineers: Set<string> }>();
      engineers.forEach(eng => {
        if (!teamStats.has(eng.team)) {
          teamStats.set(eng.team, { score: 0, engineers: new Set() });
        }
        const team = teamStats.get(eng.team)!;
        team.score += eng.score;
        team.engineers.add(eng.engineer);
      });

      const topTeamEntry = Array.from(teamStats.entries()).reduce((max, [team, stats]) => 
        stats.score > max[1].score ? [team, stats] : max, Array.from(teamStats.entries())[0]);

      awards.push({
        sprintId,
        sprintName: sprintId === '000' ? 'Sprint 000 (Unparsed)' : `Sprint ${sprintId}`,
        topContributor: {
          engineer: topContributor.engineer,
          team: topContributor.team,
          score: topContributor.score,
          storyPoints: topContributor.storyPoints,
          stories: topContributor.stories,
        },
        topStoryPoints: {
          engineer: topStoryPoints.engineer,
          team: topStoryPoints.team,
          points: topStoryPoints.storyPoints,
          stories: topStoryPoints.stories,
        },
        topDefectFixer: {
          engineer: topDefectFixer.engineer,
          team: topDefectFixer.team,
          defects: topDefectFixer.defects,
        },
        topTeam: {
          team: topTeamEntry[0],
          totalScore: topTeamEntry[1].score,
          engineers: topTeamEntry[1].engineers.size,
        },
      });
    });

    // Sort by sprint ID descending (most recent first)
    return awards.sort((a, b) => {
      if (a.sprintId === '000') return 1;
      if (b.sprintId === '000') return -1;
      return parseInt(b.sprintId) - parseInt(a.sprintId);
    });
  }, [stories]);

  // Auto-select latest sprint on mount
  useEffect(() => {
    if (!isInitialized && sprintAwards.length > 0) {
      // Select the first sprint (most recent, excluding '000')
      const latestSprint = sprintAwards.find(a => a.sprintId !== '000');
      if (latestSprint) {
        setSelectedSprint(latestSprint.sprintId);
      }
      setIsInitialized(true);
    }
  }, [sprintAwards, isInitialized]);

  // Overall hall of fame (all time)
  const overallChampions = useMemo(() => {
    const sorted = [...engineerMetrics].sort((a, b) => b.contributionScore - a.contributionScore);
    return sorted.slice(0, 10);
  }, [engineerMetrics]);

  // Navigation helpers
  const currentIndex = selectedSprint ? sprintAwards.findIndex(a => a.sprintId === selectedSprint) : -1;
  const canGoPrevious = currentIndex > 0;
  const canGoNext = currentIndex < sprintAwards.length - 1 && currentIndex !== -1;

  const goToPrevious = () => {
    if (canGoPrevious) {
      setSelectedSprint(sprintAwards[currentIndex - 1].sprintId);
    }
  };

  const goToNext = () => {
    if (canGoNext) {
      setSelectedSprint(sprintAwards[currentIndex + 1].sprintId);
    }
  };

  if (sprintAwards.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-500">
        <div className="text-center">
          <p className="text-lg mb-2">No sprint data available for Hall of Fame</p>
          <p className="text-sm">Please import data with valid sprint information</p>
        </div>
      </div>
    );
  }

  const displayAwards = selectedSprint 
    ? sprintAwards.filter(a => a.sprintId === selectedSprint)
    : sprintAwards;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-yellow-50 via-amber-50 to-orange-50 rounded-xl p-6 border-2 border-yellow-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
              <span className="text-4xl">🏆</span>
              Hall of Fame
            </h2>
            <p className="text-gray-600">Celebrating our top performers and achievers</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Total Sprints</p>
            <p className="text-3xl font-bold text-amber-600">{sprintAwards.length}</p>
          </div>
        </div>
      </div>


      {/* Sprint Navigation */}
      <div className="bg-white rounded-xl shadow-md border-2 border-gray-200 p-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          {/* Previous/Next Navigation */}
          <div className="flex items-center gap-2">
            <button
              onClick={goToPrevious}
              disabled={!canGoPrevious}
              className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                canGoPrevious
                  ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              <span>←</span>
              Previous
            </button>
            <button
              onClick={goToNext}
              disabled={!canGoNext}
              className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                canGoNext
                  ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              Next
              <span>→</span>
            </button>
          </div>

          {/* Sprint Dropdown */}
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-gray-700">Select Sprint:</label>
            <select
              value={selectedSprint || 'all'}
              onChange={(e) => setSelectedSprint(e.target.value === 'all' ? null : e.target.value)}
              className="px-4 py-2 rounded-lg border-2 border-gray-300 font-medium text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
            >
              <option value="all">All Sprints</option>
              {sprintAwards.map(award => (
                <option key={award.sprintId} value={award.sprintId}>
                  {award.sprintName}
                </option>
              ))}
            </select>
          </div>

          {/* View All Button */}
          <button
            onClick={() => setSelectedSprint(null)}
            className="px-4 py-2 rounded-lg font-medium transition-all bg-purple-100 text-purple-700 hover:bg-purple-200"
          >
            View All Sprints
          </button>
        </div>

        {/* Current Sprint Info */}
        {selectedSprint && (
          <div className="mt-3 pt-3 border-t border-gray-200">
            <p className="text-sm text-gray-600">
              Viewing: <span className="font-bold text-gray-900">Sprint {selectedSprint}</span>
              {currentIndex !== -1 && (
                <span className="ml-2 text-gray-500">
                  ({currentIndex + 1} of {sprintAwards.length})
                </span>
              )}
            </p>
          </div>
        )}
      </div>

      {/* Overall Champions */}
      {!selectedSprint && (
        <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 border-2 border-purple-200">
          <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <span className="text-2xl">👑</span>
            All-Time Champions
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {overallChampions.slice(0, 5).map((engineer, index) => (
              <div
                key={engineer.engineer}
                className="bg-white rounded-lg p-4 shadow-md hover:shadow-xl transition-shadow border-2 border-purple-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-3xl">
                    {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '⭐'}
                  </span>
                  <span className="text-lg font-bold text-purple-600">#{index + 1}</span>
                </div>
                <p className="font-bold text-gray-900 text-sm mb-1 truncate" title={engineer.engineer}>
                  {engineer.engineer}
                </p>
                <p className="text-xs text-gray-500 mb-2">{getTeamDisplayName(engineer.assignmentGroup)}</p>
                <div className="text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Score:</span>
                    <span className="font-bold text-purple-600">{engineer.contributionScore.toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Stories:</span>
                    <span className="font-semibold">{engineer.storiesCompleted}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sprint Awards */}
      <div className="space-y-6">
        {displayAwards.map(award => (
          <div
            key={award.sprintId}
            className="bg-white rounded-xl shadow-lg border-2 border-gray-200 overflow-hidden"
          >
            {/* Sprint Header */}
            <div className="bg-gradient-to-r from-blue-500 to-purple-500 px-6 py-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold">{award.sprintName}</h3>
                </div>
                <span className="text-4xl">🎯</span>
              </div>
            </div>

            {/* Awards Grid */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Top Contributor */}
              <div className="bg-gradient-to-br from-yellow-50 to-amber-50 rounded-lg p-4 border-2 border-yellow-300">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-3xl">🏆</span>
                  <h4 className="font-bold text-gray-900">Top Contributor</h4>
                </div>
                <p className="font-bold text-lg text-gray-900 mb-1">{award.topContributor.engineer}</p>
                <p className="text-xs text-gray-600 mb-3">{getTeamDisplayName(award.topContributor.team)}</p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Score:</span>
                    <span className="font-bold text-amber-600">{award.topContributor.score.toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Stories:</span>
                    <span className="font-semibold">{award.topContributor.stories}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Points:</span>
                    <span className="font-semibold">{award.topContributor.storyPoints}</span>
                  </div>
                </div>
              </div>

              {/* Top Story Points */}
              <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-4 border-2 border-blue-300">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-3xl">⭐</span>
                  <h4 className="font-bold text-gray-900">Story Points Leader</h4>
                </div>
                <p className="font-bold text-lg text-gray-900 mb-1">{award.topStoryPoints.engineer}</p>
                <p className="text-xs text-gray-600 mb-3">{getTeamDisplayName(award.topStoryPoints.team)}</p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Points:</span>
                    <span className="font-bold text-blue-600">{award.topStoryPoints.points}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Stories:</span>
                    <span className="font-semibold">{award.topStoryPoints.stories}</span>
                  </div>
                </div>
              </div>

              {/* Top Defect Fixer */}
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4 border-2 border-green-300">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-3xl">🐛</span>
                  <h4 className="font-bold text-gray-900">Bug Crusher</h4>
                </div>
                <p className="font-bold text-lg text-gray-900 mb-1">{award.topDefectFixer.engineer}</p>
                <p className="text-xs text-gray-600 mb-3">{getTeamDisplayName(award.topDefectFixer.team)}</p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Defects Fixed:</span>
                    <span className="font-bold text-green-600">{award.topDefectFixer.defects}</span>
                  </div>
                </div>
              </div>

              {/* Top Team */}
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4 border-2 border-purple-300">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-3xl">👥</span>
                  <h4 className="font-bold text-gray-900">Team Excellence</h4>
                </div>
                <p className="font-bold text-lg text-gray-900 mb-1">{getTeamDisplayName(award.topTeam.team)}</p>
                <p className="text-xs text-gray-600 mb-3">{award.topTeam.engineers} engineers</p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Team Score:</span>
                    <span className="font-bold text-purple-600">{award.topTeam.totalScore.toFixed(0)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
