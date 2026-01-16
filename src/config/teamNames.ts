/**
 * Centralized mapping for assignment group names to display names
 * This provides better readability across the application
 */

// Default team name mappings
const DEFAULT_TEAM_NAMES: Record<string, string> = {
  'DEV-PIO-LENS': 'PIO LENS',
  'Dev-AE-Automation Center': 'Automation Center',
  'Dev-AE-RPA-Enablement': 'RPA Enablement',
  'Dev-AE-RPA-Jarvis': 'RPA Jarvis',
  'Dev-AE-RPA-Skynet': 'RPA Skynet',
  'Dev-Web-Agents': 'Web Agents',
  'Dev-Web-Agents-snowsk8s': 'Web Agents (Snow)',
};

// Load custom team names from localStorage if available
const loadTeamNames = (): Record<string, string> => {
  try {
    const stored = localStorage.getItem('app_settings');
    if (stored) {
      const settings = JSON.parse(stored);
      if (settings.teamNames) {
        return { ...DEFAULT_TEAM_NAMES, ...settings.teamNames };
      }
    }
  } catch (e) {
    console.error('Failed to load custom team names:', e);
  }
  return { ...DEFAULT_TEAM_NAMES };
};

export const TEAM_NAME_MAP: Record<string, string> = loadTeamNames();

/**
 * Get display name for an assignment group
 * Returns the mapped name if available, otherwise returns the original name
 */
export const getTeamDisplayName = (assignmentGroup: string): string => {
  return TEAM_NAME_MAP[assignmentGroup] || assignmentGroup;
};

/**
 * Get original assignment group name from display name
 * Useful for reverse lookups
 */
export const getTeamOriginalName = (displayName: string): string => {
  const entry = Object.entries(TEAM_NAME_MAP).find(([_, value]) => value === displayName);
  return entry ? entry[0] : displayName;
};
