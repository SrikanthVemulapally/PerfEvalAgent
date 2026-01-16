import { Story, Defect } from '../types';

// Use relative URL for API calls - works on both localhost and deployed server
// In development: /api will proxy to localhost:3001/api (via Vite config)
// In production: /api will be served by the same server
const API_BASE_URL = '/api';

// Log the current window location for debugging
console.log('🌐 API Service Initialized');
console.log('   Current URL:', window.location.href);
console.log('   API Base:', API_BASE_URL);
console.log('   Full API URL:', window.location.origin + API_BASE_URL);

// API Service for backend communication
export class ApiService {
  // Import stories and defects
  static async importData(stories: Story[], defects: Defect[]) {
    try {
      console.log(`Importing ${stories.length} stories and ${defects.length} defects to database...`);
      
      const response = await fetch(`${API_BASE_URL}/data/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stories, defects }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Import failed:', response.status, errorText);
        throw new Error(`Failed to import data: ${response.statusText} - ${errorText}`);
      }

      const result = await response.json();
      console.log('Import successful:', result);
      return result;
    } catch (error) {
      console.error('Error importing data:', error);
      throw error;
    }
  }

  // Get all stories
  static async getStories(): Promise<Story[]> {
    const response = await fetch(`${API_BASE_URL}/data/stories`);

    if (!response.ok) {
      throw new Error(`Failed to fetch stories: ${response.statusText}`);
    }

    const data = await response.json();
    return data.stories;
  }

  // Get all defects
  static async getDefects(): Promise<Defect[]> {
    const response = await fetch(`${API_BASE_URL}/data/defects`);

    if (!response.ok) {
      throw new Error(`Failed to fetch defects: ${response.statusText}`);
    }

    const data = await response.json();
    return data.defects;
  }

  // Get all data (stories and defects)
  static async getAllData(): Promise<{ stories: Story[]; defects: Defect[] }> {
    try {
      const fullUrl = `${API_BASE_URL}/data/all`;
      const absoluteUrl = new URL(fullUrl, window.location.origin).href;
      
      console.log('📥 Fetching all data from:', absoluteUrl);
      console.log('   Window origin:', window.location.origin);
      console.log('   Request URL:', fullUrl);
      
      const response = await fetch(fullUrl);

      if (!response.ok) {
        console.warn(`❌ Failed to fetch data: ${response.statusText}`);
        console.warn('   Response URL:', response.url);
        return { stories: [], defects: [] };
      }

      const data = await response.json();
      console.log(`✅ Data loaded successfully: ${data.stories?.length || 0} stories, ${data.defects?.length || 0} defects`);
      console.log('   Response URL:', response.url);
      
      return { 
        stories: data.stories || [], 
        defects: data.defects || [] 
      };
    } catch (error) {
      console.error('❌ Error fetching data:', error);
      return { stories: [], defects: [] };
    }
  }

  // Get database statistics
  static async getStats() {
    const response = await fetch(`${API_BASE_URL}/data/stats`);

    if (!response.ok) {
      throw new Error(`Failed to fetch stats: ${response.statusText}`);
    }

    return await response.json();
  }

  // Get all teams
  static async getTeams() {
    const response = await fetch(`${API_BASE_URL}/data/teams`);

    if (!response.ok) {
      throw new Error(`Failed to fetch teams: ${response.statusText}`);
    }

    const data = await response.json();
    return data.teams;
  }

  // Update team display name
  static async updateTeamName(originalName: string, displayName: string) {
    const response = await fetch(`${API_BASE_URL}/data/teams/${encodeURIComponent(originalName)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName }),
    });

    if (!response.ok) {
      throw new Error(`Failed to update team: ${response.statusText}`);
    }

    return await response.json();
  }
}
