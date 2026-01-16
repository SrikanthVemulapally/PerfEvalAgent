import {
  Story,
  Defect,
  EngineerMetrics,
  TeamMetrics,
  GlobalMetrics,
  Filters,
} from '../types';
import {
  STORY_TYPE_WEIGHT,
  DEFAULT_STORY_WEIGHT,
  DEFECT_SEVERITY_WEIGHT,
  DEFAULT_DEFECT_WEIGHT,
  COMPLETED_STATES,
} from './constants';

export const filterData = (
  stories: Story[],
  defects: Defect[],
  filters: Filters
): { filteredStories: Story[]; filteredDefects: Defect[] } => {
  const filteredStories = stories.filter((story) => {
    if (filters.targetVersion.length > 0 && !filters.targetVersion.includes(story.targetVersion)) {
      return false;
    }
    // Use sprintId for filtering - normalized 3-digit sprint number
    // Fallback for old data: extract from sprint name if sprintId is missing
    if (filters.sprint.length > 0) {
      const storySprintId = story.sprintId || (() => {
        const match = story.sprint?.match(/\d{3}/);
        return match ? match[0] : '000';
      })();
      if (!filters.sprint.includes(storySprintId)) {
        return false;
      }
    }
    if (filters.assignmentGroup.length > 0 && !filters.assignmentGroup.includes(story.assignmentGroup)) {
      return false;
    }
    if (filters.searchTerm && !story.assignee.toLowerCase().includes(filters.searchTerm.toLowerCase())) {
      return false;
    }
    return true;
  });

  const filteredDefects = defects.filter((defect) => {
    if (filters.targetVersion.length > 0 && !filters.targetVersion.includes(defect.targetVersion)) {
      return false;
    }
    if (filters.assignmentGroup.length > 0 && !filters.assignmentGroup.includes(defect.assignmentGroup)) {
      return false;
    }
    if (filters.searchTerm && !defect.assignee.toLowerCase().includes(filters.searchTerm.toLowerCase())) {
      return false;
    }
    return true;
  });

  return { filteredStories, filteredDefects };
};

export const calculateEngineerMetrics = (
  stories: Story[],
  defects: Defect[]
): EngineerMetrics[] => {
  const engineerMap = new Map<string, EngineerMetrics>();

  // Process stories
  stories.forEach((story) => {
    if (!COMPLETED_STATES.includes(story.state) || !story.assignee) return;

    const engineer = story.assignee;
    if (!engineerMap.has(engineer)) {
      engineerMap.set(engineer, {
        engineer,
        assignmentGroup: story.assignmentGroup,
        storiesCompleted: 0,
        storyPointsCompleted: 0,
        weightedStoryScore: 0,
        defectsFixed: 0,
        weightedDefectScore: 0,
        contributionScore: 0,
        normalizedScore: 0,
      });
    }

    const metrics = engineerMap.get(engineer)!;
    metrics.storiesCompleted++;
    metrics.storyPointsCompleted += story.storyPoints;
    
    const weight = STORY_TYPE_WEIGHT[story.type] || DEFAULT_STORY_WEIGHT;
    metrics.weightedStoryScore += story.storyPoints * weight;
  });

  // Process defects
  defects.forEach((defect) => {
    if (!COMPLETED_STATES.includes(defect.state) || !defect.assignee) return;

    const engineer = defect.assignee;
    if (!engineerMap.has(engineer)) {
      engineerMap.set(engineer, {
        engineer,
        assignmentGroup: defect.assignmentGroup,
        storiesCompleted: 0,
        storyPointsCompleted: 0,
        weightedStoryScore: 0,
        defectsFixed: 0,
        weightedDefectScore: 0,
        contributionScore: 0,
        normalizedScore: 0,
      });
    }

    const metrics = engineerMap.get(engineer)!;
    metrics.defectsFixed++;
    
    const weight = DEFECT_SEVERITY_WEIGHT[defect.severity] || DEFAULT_DEFECT_WEIGHT;
    metrics.weightedDefectScore += defect.storyPoints * weight;
  });

  // Calculate contribution scores
  const metricsArray = Array.from(engineerMap.values());
  metricsArray.forEach((metrics) => {
    metrics.contributionScore = metrics.weightedStoryScore + metrics.weightedDefectScore;
  });

  // Normalize scores (0-100)
  const maxScore = Math.max(...metricsArray.map((m) => m.contributionScore), 1);
  metricsArray.forEach((metrics) => {
    metrics.normalizedScore = (metrics.contributionScore / maxScore) * 100;
  });

  return metricsArray.sort((a, b) => b.contributionScore - a.contributionScore);
};

export const calculateTeamMetrics = (
  engineerMetrics: EngineerMetrics[]
): TeamMetrics[] => {
  const teamMap = new Map<string, TeamMetrics>();

  engineerMetrics.forEach((engineer) => {
    const team = engineer.assignmentGroup;
    if (!teamMap.has(team)) {
      teamMap.set(team, {
        team,
        storiesCompleted: 0,
        storyPointsCompleted: 0,
        defectsFixed: 0,
        totalScore: 0,
        avgContributionScore: 0,
        engineerCount: 0,
      });
    }

    const teamMetrics = teamMap.get(team)!;
    teamMetrics.storiesCompleted += engineer.storiesCompleted;
    teamMetrics.storyPointsCompleted += engineer.storyPointsCompleted;
    teamMetrics.defectsFixed += engineer.defectsFixed;
    teamMetrics.totalScore += engineer.contributionScore;
    teamMetrics.engineerCount++;
  });

  const teamsArray = Array.from(teamMap.values());
  teamsArray.forEach((team) => {
    team.avgContributionScore = team.totalScore / team.engineerCount;
  });

  // Sort by average contribution per engineer (team efficiency/productivity)
  // This shows which teams are most productive per person
  return teamsArray.sort((a, b) => b.avgContributionScore - a.avgContributionScore);
};

export const calculateGlobalMetrics = (
  engineerMetrics: EngineerMetrics[]
): GlobalMetrics => {
  const totalStoryPoints = engineerMetrics.reduce(
    (sum, m) => sum + m.storyPointsCompleted,
    0
  );
  const totalDefectsFixed = engineerMetrics.reduce(
    (sum, m) => sum + m.defectsFixed,
    0
  );
  const engineerCount = engineerMetrics.length;
  const topPerformer = engineerMetrics.length > 0 ? engineerMetrics[0] : null;

  return {
    totalStoryPoints,
    totalDefectsFixed,
    engineerCount,
    topPerformer,
  };
};
