import { db } from '../db.js';
import { masterDataRepo } from './masterDataRepository.js';

export interface StoryInput {
  id: string;
  type: string;
  title: string;
  targetVersion: string;
  epic: string;
  sprint: string;
  sprintId: string;
  assignmentGroup: string;
  storyPoints: number;
  assignee: string;
  state: string;
}

export class StoriesRepository {
  // Save stories with proper normalization
  saveStories(stories: StoryInput[]) {
    const transaction = db.transaction((storiesData: StoryInput[]) => {
      // Clear existing stories
      db.prepare('DELETE FROM stories').run();
      
      const insertStmt = db.prepare(`
        INSERT OR REPLACE INTO stories (
          id, type, title, epic, state, story_points,
          sprint_id, target_version_id, team_id, assignee_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      for (const story of storiesData) {
        // Get or create master data IDs
        const sprintId = story.sprintId ? masterDataRepo.getOrCreateSprint(story.sprintId, story.sprint) : undefined;
        const versionId = story.targetVersion ? masterDataRepo.getOrCreateVersion(story.targetVersion) : undefined;
        const teamId = story.assignmentGroup ? masterDataRepo.getOrCreateTeam(story.assignmentGroup) : undefined;
        const engineerId = story.assignee ? masterDataRepo.getOrCreateEngineer(story.assignee, teamId ?? undefined) : undefined;
        
        insertStmt.run(
          story.id,
          story.type,
          story.title,
          story.epic || null,
          story.state,
          story.storyPoints || 0,
          sprintId,
          versionId,
          teamId,
          engineerId
        );
      }
      
      // Record import
      db.prepare(`
        INSERT INTO import_history (import_type, record_count, imported_at)
        VALUES ('stories', ?, CURRENT_TIMESTAMP)
      `).run(storiesData.length);
    });
    
    transaction(stories);
    return { success: true, count: stories.length };
  }
  
  // Get all stories with denormalized data
  getAllStories() {
    try {
      const result = db.prepare(`
        SELECT 
          s.id,
          s.type,
          s.title,
          s.epic,
          s.state,
          s.story_points as storyPoints,
          sp.sprint_id as sprintId,
          sp.sprint_name as sprint,
          tv.version_name as targetVersion,
          t.original_name as assignmentGroup,
          e.name as assignee
        FROM stories s
        LEFT JOIN sprints sp ON s.sprint_id = sp.id
        LEFT JOIN target_versions tv ON s.target_version_id = tv.id
        LEFT JOIN teams t ON s.team_id = t.id
        LEFT JOIN engineers e ON s.assignee_id = e.id
        ORDER BY s.id
      `).all();
      return result || [];
    } catch (error) {
      console.error('Error fetching stories:', error);
      return [];
    }
  }
  
  // Get stories by sprint
  getStoriesBySprint(sprintId: string) {
    return db.prepare(`
      SELECT 
        s.id,
        s.type,
        s.title,
        s.epic,
        s.state,
        s.story_points as storyPoints,
        sp.sprint_id as sprintId,
        sp.sprint_name as sprint,
        tv.version_name as targetVersion,
        t.original_name as assignmentGroup,
        e.name as assignee
      FROM stories s
      LEFT JOIN sprints sp ON s.sprint_id = sp.id
      LEFT JOIN target_versions tv ON s.target_version_id = tv.id
      LEFT JOIN teams t ON s.team_id = t.id
      LEFT JOIN engineers e ON s.assignee_id = e.id
      WHERE sp.sprint_id = ?
      ORDER BY s.id
    `).all(sprintId);
  }
  
  // Get stories by team
  getStoriesByTeam(teamName: string) {
    return db.prepare(`
      SELECT 
        s.id,
        s.type,
        s.title,
        s.epic,
        s.state,
        s.story_points as storyPoints,
        sp.sprint_id as sprintId,
        sp.sprint_name as sprint,
        tv.version_name as targetVersion,
        t.original_name as assignmentGroup,
        e.name as assignee
      FROM stories s
      LEFT JOIN sprints sp ON s.sprint_id = sp.id
      LEFT JOIN target_versions tv ON s.target_version_id = tv.id
      LEFT JOIN teams t ON s.team_id = t.id
      LEFT JOIN engineers e ON s.assignee_id = e.id
      WHERE t.original_name = ?
      ORDER BY s.id
    `).all(teamName);
  }
  
  // Get count
  getCount() {
    const result = db.prepare('SELECT COUNT(*) as count FROM stories').get() as { count: number };
    return result.count;
  }
}

export const storiesRepo = new StoriesRepository();
