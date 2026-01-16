import { Story, Defect } from '../types';
import { storiesDB, defectsDB, dbUtils, initDatabase } from './database';

// Initialize database on module load
initDatabase().catch(console.error);

// Stories
export const saveStories = async (stories: Story[]): Promise<void> => {
  try {
    await storiesDB.saveAll(stories);
    // Also save last import date to localStorage for quick access
    localStorage.setItem('perf_eval_last_import', new Date().toISOString());
    console.log(`Saved ${stories.length} stories to database`);
  } catch (error) {
    console.error('Failed to save stories:', error);
    throw error;
  }
};

export const loadStories = async (): Promise<Story[]> => {
  try {
    const stories = await storiesDB.getAll();
    console.log(`Loaded ${stories.length} stories from database`);
    return stories;
  } catch (error) {
    console.error('Failed to load stories:', error);
    return [];
  }
};

// Defects
export const saveDefects = async (defects: Defect[]): Promise<void> => {
  try {
    await defectsDB.saveAll(defects);
    console.log(`Saved ${defects.length} defects to database`);
  } catch (error) {
    console.error('Failed to save defects:', error);
    throw error;
  }
};

export const loadDefects = async (): Promise<Defect[]> => {
  try {
    const defects = await defectsDB.getAll();
    console.log(`Loaded ${defects.length} defects from database`);
    return defects;
  } catch (error) {
    console.error('Failed to load defects:', error);
    return [];
  }
};

// Settings (keep in localStorage as they're small)
export interface AppSettings {
  azureOpenAIKey?: string;
  azureOpenAIEndpoint?: string;
  azureOpenAIDeployment?: string;
}

export const saveSettings = (settings: AppSettings): void => {
  try {
    localStorage.setItem('perf_eval_settings', JSON.stringify(settings));
  } catch (error) {
    console.error('Failed to save settings:', error);
  }
};

export const loadSettings = (): AppSettings => {
  try {
    const data = localStorage.getItem('perf_eval_settings');
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('Failed to load settings:', error);
    return {};
  }
};

// Last import date
export const getLastImportDate = (): Date | null => {
  try {
    const data = localStorage.getItem('perf_eval_last_import');
    return data ? new Date(data) : null;
  } catch (error) {
    console.error('Failed to get last import date:', error);
    return null;
  }
};

// Clear all data
export const clearAllData = async (): Promise<void> => {
  try {
    await dbUtils.clearAll();
    localStorage.removeItem('perf_eval_last_import');
    localStorage.removeItem('perf_eval_settings');
    console.log('All data cleared from database');
  } catch (error) {
    console.error('Failed to clear data:', error);
    throw error;
  }
};

// Check if data exists
export const hasStoredData = async (): Promise<boolean> => {
  try {
    return await dbUtils.hasData();
  } catch (error) {
    console.error('Failed to check stored data:', error);
    return false;
  }
};

// Get database statistics
export const getDataStats = async () => {
  try {
    return await dbUtils.getStats();
  } catch (error) {
    console.error('Failed to get data stats:', error);
    return { stories: 0, defects: 0, sprints: 0, teams: 0 };
  }
};

// Export/Import for backup
export const exportAllData = async () => {
  try {
    return await dbUtils.exportData();
  } catch (error) {
    console.error('Failed to export data:', error);
    throw error;
  }
};

export const importAllData = async (data: { stories: Story[]; defects: Defect[] }) => {
  try {
    await dbUtils.importData(data);
    localStorage.setItem('perf_eval_last_import', new Date().toISOString());
    console.log('Data imported successfully');
  } catch (error) {
    console.error('Failed to import data:', error);
    throw error;
  }
};
