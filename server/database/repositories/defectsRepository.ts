import { db } from '../db.js';
import { masterDataRepo } from './masterDataRepository.js';

export interface DefectInput {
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

export class DefectsRepository {
  // Save defects with proper normalization
  saveDefects(defects: DefectInput[]) {
    const transaction = db.transaction((defectsData: DefectInput[]) => {
      // Clear existing defects
      db.prepare('DELETE FROM defects').run();
      
      const insertStmt = db.prepare(`
        INSERT OR REPLACE INTO defects (
          id, problem_number, classification, severity, priority,
          state, title, story_points, target_version_id, team_id, assignee_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      for (const defect of defectsData) {
        // Get or create master data IDs
        const versionId = defect.targetVersion ? masterDataRepo.getOrCreateVersion(defect.targetVersion) : undefined;
        const teamId = defect.assignmentGroup ? masterDataRepo.getOrCreateTeam(defect.assignmentGroup) : undefined;
        const engineerId = defect.assignee ? masterDataRepo.getOrCreateEngineer(defect.assignee, teamId ?? undefined) : undefined;
        
        insertStmt.run(
          defect.id,
          defect.problemNumber || null,
          defect.classification || null,
          defect.severity || null,
          defect.priority || null,
          defect.state,
          defect.title,
          defect.storyPoints || 1,
          versionId,
          teamId,
          engineerId
        );
      }
      
      // Record import
      db.prepare(`
        INSERT INTO import_history (import_type, record_count, imported_at)
        VALUES ('defects', ?, CURRENT_TIMESTAMP)
      `).run(defectsData.length);
    });
    
    transaction(defects);
    return { success: true, count: defects.length };
  }
  
  // Get all defects with denormalized data
  getAllDefects() {
    try {
      const result = db.prepare(`
        SELECT 
          d.id,
          d.problem_number as problemNumber,
          d.classification,
          d.severity,
          d.priority,
          d.state,
          d.title,
          d.story_points as storyPoints,
          tv.version_name as targetVersion,
          t.original_name as assignmentGroup,
          e.name as assignee
        FROM defects d
        LEFT JOIN target_versions tv ON d.target_version_id = tv.id
        LEFT JOIN teams t ON d.team_id = t.id
        LEFT JOIN engineers e ON d.assignee_id = e.id
        ORDER BY d.id
      `).all();
      return result || [];
    } catch (error) {
      console.error('Error fetching defects:', error);
      return [];
    }
  }
  
  // Get defects by team
  getDefectsByTeam(teamName: string) {
    return db.prepare(`
      SELECT 
        d.id,
        d.problem_number as problemNumber,
        d.classification,
        d.severity,
        d.priority,
        d.state,
        d.title,
        d.story_points as storyPoints,
        tv.version_name as targetVersion,
        t.original_name as assignmentGroup,
        e.name as assignee
      FROM defects d
      LEFT JOIN target_versions tv ON d.target_version_id = tv.id
      LEFT JOIN teams t ON d.team_id = t.id
      LEFT JOIN engineers e ON d.assignee_id = e.id
      WHERE t.original_name = ?
      ORDER BY d.id
    `).all(teamName);
  }
  
  // Get count
  getCount() {
    const result = db.prepare('SELECT COUNT(*) as count FROM defects').get() as { count: number };
    return result.count;
  }
}

export const defectsRepo = new DefectsRepository();
