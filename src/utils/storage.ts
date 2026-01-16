import { Story, Defect } from '../types';

const STORAGE_KEYS = {
  STORIES: 'perf_eval_stories',
  DEFECTS: 'perf_eval_defects',
  SETTINGS: 'perf_eval_settings',
  LAST_IMPORT: 'perf_eval_last_import',
};

export interface AppSettings {
  azureOpenAIKey?: string;
  azureOpenAIEndpoint?: string;
  azureOpenAIDeployment?: string;
}

// Stories
export const saveStories = (stories: Story[]): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.STORIES, JSON.stringify(stories));
    localStorage.setItem(STORAGE_KEYS.LAST_IMPORT, new Date().toISOString());
  } catch (error) {
    console.error('Failed to save stories:', error);
  }
};

export const loadStories = (): Story[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.STORIES);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to load stories:', error);
    return [];
  }
};

// Defects
export const saveDefects = (defects: Defect[]): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.DEFECTS, JSON.stringify(defects));
  } catch (error) {
    console.error('Failed to save defects:', error);
  }
};

export const loadDefects = (): Defect[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.DEFECTS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to load defects:', error);
    return [];
  }
};

// Settings
export const saveSettings = (settings: AppSettings): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (error) {
    console.error('Failed to save settings:', error);
  }
};

export const loadSettings = (): AppSettings => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('Failed to load settings:', error);
    return {};
  }
};

// Last import date
export const getLastImportDate = (): Date | null => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.LAST_IMPORT);
    return data ? new Date(data) : null;
  } catch (error) {
    console.error('Failed to get last import date:', error);
    return null;
  }
};

// Clear all data
export const clearAllData = (): void => {
  try {
    Object.values(STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
  } catch (error) {
    console.error('Failed to clear data:', error);
  }
};

// Check if data exists
export const hasStoredData = (): boolean => {
  return loadStories().length > 0 && loadDefects().length > 0;
};
