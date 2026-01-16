import Dexie, { Table } from 'dexie';
import { Story, Defect } from '../types';

// Define the database schema
export class PerformanceDatabase extends Dexie {
  stories!: Table<Story, string>;
  defects!: Table<Defect, string>;

  constructor() {
    super('PerformanceEvalDB');
    
    // Define schema version 1
    this.version(1).stores({
      stories: 'id, sprintId, assignmentGroup, assignee, targetVersion, state, sprint',
      defects: 'id, assignmentGroup, assignee, targetVersion, state, problemNumber'
    });
  }
}

// Create database instance
export const db = new PerformanceDatabase();

// Database operations for Stories
export const storiesDB = {
  // Save all stories (bulk insert/update)
  async saveAll(stories: Story[]): Promise<void> {
    await db.stories.clear();
    await db.stories.bulkAdd(stories);
  },

  // Get all stories
  async getAll(): Promise<Story[]> {
    return await db.stories.toArray();
  },

  // Get stories by sprint
  async getBySprint(sprintId: string): Promise<Story[]> {
    return await db.stories.where('sprintId').equals(sprintId).toArray();
  },

  // Get stories by team
  async getByTeam(team: string): Promise<Story[]> {
    return await db.stories.where('assignmentGroup').equals(team).toArray();
  },

  // Get stories by assignee
  async getByAssignee(assignee: string): Promise<Story[]> {
    return await db.stories.where('assignee').equals(assignee).toArray();
  },

  // Get stories with filters
  async getFiltered(filters: {
    sprints?: string[];
    teams?: string[];
    versions?: string[];
  }): Promise<Story[]> {
    let collection = db.stories.toCollection();

    if (filters.sprints && filters.sprints.length > 0) {
      collection = db.stories.where('sprintId').anyOf(filters.sprints);
    }

    let results = await collection.toArray();

    // Apply additional filters
    if (filters.teams && filters.teams.length > 0) {
      results = results.filter(s => filters.teams!.includes(s.assignmentGroup));
    }

    if (filters.versions && filters.versions.length > 0) {
      results = results.filter(s => filters.versions!.includes(s.targetVersion));
    }

    return results;
  },

  // Get unique sprint IDs
  async getUniqueSprints(): Promise<string[]> {
    const stories = await db.stories.toArray();
    return [...new Set(stories.map(s => s.sprintId))].sort();
  },

  // Get unique teams
  async getUniqueTeams(): Promise<string[]> {
    const stories = await db.stories.toArray();
    return [...new Set(stories.map(s => s.assignmentGroup))].sort();
  },

  // Get unique versions
  async getUniqueVersions(): Promise<string[]> {
    const stories = await db.stories.toArray();
    return [...new Set(stories.map(s => s.targetVersion))].sort();
  },

  // Count stories
  async count(): Promise<number> {
    return await db.stories.count();
  },

  // Clear all stories
  async clear(): Promise<void> {
    await db.stories.clear();
  }
};

// Database operations for Defects
export const defectsDB = {
  // Save all defects (bulk insert/update)
  async saveAll(defects: Defect[]): Promise<void> {
    await db.defects.clear();
    await db.defects.bulkAdd(defects);
  },

  // Get all defects
  async getAll(): Promise<Defect[]> {
    return await db.defects.toArray();
  },

  // Get defects by team
  async getByTeam(team: string): Promise<Defect[]> {
    return await db.defects.where('assignmentGroup').equals(team).toArray();
  },

  // Get defects by assignee
  async getByAssignee(assignee: string): Promise<Defect[]> {
    return await db.defects.where('assignee').equals(assignee).toArray();
  },

  // Count defects
  async count(): Promise<number> {
    return await db.defects.count();
  },

  // Clear all defects
  async clear(): Promise<void> {
    await db.defects.clear();
  }
};

// Utility functions
export const dbUtils = {
  // Check if database has data
  async hasData(): Promise<boolean> {
    const storyCount = await storiesDB.count();
    const defectCount = await defectsDB.count();
    return storyCount > 0 && defectCount > 0;
  },

  // Clear all data
  async clearAll(): Promise<void> {
    await storiesDB.clear();
    await defectsDB.clear();
  },

  // Get database stats
  async getStats(): Promise<{
    stories: number;
    defects: number;
    sprints: number;
    teams: number;
  }> {
    const [stories, defects, sprints, teams] = await Promise.all([
      storiesDB.count(),
      defectsDB.count(),
      storiesDB.getUniqueSprints().then(s => s.length),
      storiesDB.getUniqueTeams().then(t => t.length)
    ]);

    return { stories, defects, sprints, teams };
  },

  // Export data (for backup)
  async exportData(): Promise<{ stories: Story[]; defects: Defect[] }> {
    const [stories, defects] = await Promise.all([
      storiesDB.getAll(),
      defectsDB.getAll()
    ]);

    return { stories, defects };
  },

  // Import data (from backup)
  async importData(data: { stories: Story[]; defects: Defect[] }): Promise<void> {
    await storiesDB.saveAll(data.stories);
    await defectsDB.saveAll(data.defects);
  }
};

// Initialize database
export const initDatabase = async (): Promise<void> => {
  try {
    await db.open();
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
};
