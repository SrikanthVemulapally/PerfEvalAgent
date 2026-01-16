export interface Story {
  id: string;
  type: string;
  title: string;
  targetVersion: string;
  epic: string;
  sprint: string; // Original sprint name from import
  sprintId: string; // Normalized 3-digit sprint number (e.g., "341", "350", "000" for unmatched)
  assignmentGroup: string;
  storyPoints: number;
  assignee: string;
  state: string;
}

export interface Defect {
  id: string;
  problemNumber: string;
  classification: string;
  severity: string;
  state: string;
  assignee: string;
  assignmentGroup: string;
  priority: string;
  targetVersion: string;
  title: string;
  storyPoints: number;
}

export interface EngineerMetrics {
  engineer: string;
  assignmentGroup: string;
  storiesCompleted: number;
  storyPointsCompleted: number;
  weightedStoryScore: number;
  defectsFixed: number;
  weightedDefectScore: number;
  contributionScore: number;
  normalizedScore: number;
}

export interface TeamMetrics {
  team: string;
  storiesCompleted: number;
  storyPointsCompleted: number;
  defectsFixed: number;
  totalScore: number;
  avgContributionScore: number;
  engineerCount: number;
}

export interface Filters {
  targetVersion: string[];
  sprint: string[];
  assignmentGroup: string[];
  searchTerm: string;
}

export interface FilterOptions {
  targetVersions: string[];
  sprints: string[];
  assignmentGroups: string[];
  engineers: string[];
}

export interface GlobalMetrics {
  totalStoryPoints: number;
  totalDefectsFixed: number;
  engineerCount: number;
  topPerformer: EngineerMetrics | null;
}

export interface EpicSummary {
  epic: string;
  assignmentGroup?: string;
  features: string[];
  enhancements: string[];
  bugFixThemes: string[];
}

export interface ReleaseSummary {
  targetVersion: string;
  epicSummaries: EpicSummary[];
}
