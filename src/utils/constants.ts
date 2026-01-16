export const STORY_TYPE_WEIGHT: Record<string, number> = {
  Development: 1.2,
  'User Story': 1.0,
  Task: 0.8,
  Spike: 0.6,
};

export const DEFAULT_STORY_WEIGHT = 1.0;

export const DEFECT_SEVERITY_WEIGHT: Record<string, number> = {
  Sev1: 3,
  Sev2: 2,
  Sev3: 1,
};

export const DEFAULT_DEFECT_WEIGHT = 1;

export const COMPLETED_STATES = ['Complete', 'Done', 'Fixed', 'Completed', 'Closed'];
