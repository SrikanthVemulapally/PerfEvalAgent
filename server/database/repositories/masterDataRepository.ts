import { db } from '../db.js';
import type { Database } from 'better-sqlite3';

// Master data repository - handles teams, engineers, sprints, versions
export class MasterDataRepository {
  // ============================================
  // TEAMS
  // ============================================
  
  getOrCreateTeam(originalName: string, displayName?: string): number {
    const existing = db.prepare('SELECT id FROM teams WHERE original_name = ?').get(originalName) as { id: number } | undefined;
    
    if (existing) {
      return existing.id;
    }
    
    const result = db.prepare(`
      INSERT INTO teams (original_name, display_name)
      VALUES (?, ?)
    `).run(originalName, displayName || originalName);
    
    return result.lastInsertRowid as number;
  }
  
  getAllTeams() {
    return db.prepare('SELECT * FROM teams ORDER BY display_name').all();
  }
  
  updateTeamDisplayName(originalName: string, displayName: string) {
    return db.prepare(`
      UPDATE teams 
      SET display_name = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE original_name = ?
    `).run(displayName, originalName);
  }
  
  // ============================================
  // ENGINEERS
  // ============================================
  
  getOrCreateEngineer(name: string, teamId?: number): number {
    const existing = db.prepare('SELECT id FROM engineers WHERE name = ?').get(name) as { id: number } | undefined;
    
    if (existing) {
      // Update team if provided
      if (teamId) {
        db.prepare('UPDATE engineers SET team_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
          .run(teamId, existing.id);
      }
      return existing.id;
    }
    
    const result = db.prepare(`
      INSERT INTO engineers (name, team_id)
      VALUES (?, ?)
    `).run(name, teamId || null);
    
    return result.lastInsertRowid as number;
  }
  
  getAllEngineers() {
    return db.prepare(`
      SELECT e.*, t.display_name as team_name
      FROM engineers e
      LEFT JOIN teams t ON e.team_id = t.id
      ORDER BY e.name
    `).all();
  }
  
  // ============================================
  // SPRINTS
  // ============================================
  
  getOrCreateSprint(sprintId: string, sprintName: string): number {
    const existing = db.prepare('SELECT id FROM sprints WHERE sprint_id = ?').get(sprintId) as { id: number } | undefined;
    
    if (existing) {
      return existing.id;
    }
    
    const result = db.prepare(`
      INSERT INTO sprints (sprint_id, sprint_name)
      VALUES (?, ?)
    `).run(sprintId, sprintName);
    
    return result.lastInsertRowid as number;
  }
  
  getAllSprints() {
    return db.prepare('SELECT * FROM sprints ORDER BY sprint_id DESC').all();
  }
  
  // ============================================
  // TARGET VERSIONS
  // ============================================
  
  getOrCreateVersion(versionName: string): number {
    if (!versionName) return null as any;
    
    const existing = db.prepare('SELECT id FROM target_versions WHERE version_name = ?').get(versionName) as { id: number } | undefined;
    
    if (existing) {
      return existing.id;
    }
    
    const result = db.prepare(`
      INSERT INTO target_versions (version_name)
      VALUES (?)
    `).run(versionName);
    
    return result.lastInsertRowid as number;
  }
  
  getAllVersions() {
    return db.prepare('SELECT * FROM target_versions ORDER BY version_name').all();
  }
}

export const masterDataRepo = new MasterDataRepository();
