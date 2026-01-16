// Utility function to get team display name (short name if configured)
export const getTeamDisplayName = (teamName: string): string => {
  try {
    const stored = localStorage.getItem('app_settings');
    if (stored) {
      const settings = JSON.parse(stored);
      if (settings.teamNames && settings.teamNames[teamName]) {
        return settings.teamNames[teamName];
      }
    }
  } catch (e) {
    console.error('Failed to load team names from settings:', e);
  }
  return teamName; // Return original name if no short name configured
};

// Get all team name mappings
export const getAllTeamNameMappings = (): Record<string, string> => {
  try {
    const stored = localStorage.getItem('app_settings');
    if (stored) {
      const settings = JSON.parse(stored);
      return settings.teamNames || {};
    }
  } catch (e) {
    console.error('Failed to load team names from settings:', e);
  }
  return {};
};
