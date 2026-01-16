import { db } from '../database/db.js';

export interface Story {
  id: string;
  type: string;
  title: string;
  targetVersion: string;
  epic: string;
  sprint: string;
  assignmentGroup: string;
  storyPoints: number;
  assignee: string;
  state: string;
}

export interface Defect {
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

export interface ImportResult {
  batchId: number;
  storiesImported: number;
  storiesSkipped: number;
  defectsImported: number;
  defectsSkipped: number;
  duplicateStories: string[];
  duplicateDefects: string[];
}

export class DataService {
  /**
   * Import stories and defects with duplicate detection
   */
  static importData(stories: Story[], defects: Defect[]): ImportResult {
    const result: ImportResult = {
      batchId: 0,
      storiesImported: 0,
      storiesSkipped: 0,
      defectsImported: 0,
      defectsSkipped: 0,
      duplicateStories: [],
      duplicateDefects: [],
    };

    // Start transaction
    const transaction = db.transaction(() => {
      // Create import batch
      const batchInsert = db.prepare(`
        INSERT INTO import_batches (stories_count, defects_count, metadata)
        VALUES (?, ?, ?)
      `);
      
      const batchInfo = batchInsert.run(
        stories.length,
        defects.length,
        JSON.stringify({ importDate: new Date().toISOString() })
      );
      
      result.batchId = batchInfo.lastInsertRowid as number;

      // Prepare statements
      const checkStoryExists = db.prepare('SELECT id FROM stories WHERE id = ?');
      const insertStory = db.prepare(`
        INSERT INTO stories (
          id, batch_id, type, title, target_version, epic, sprint,
          assignment_group, story_points, assignee, state
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const checkDefectExists = db.prepare('SELECT id FROM defects WHERE id = ?');
      const insertDefect = db.prepare(`
        INSERT INTO defects (
          id, batch_id, problem_number, classification, severity, state,
          assignee, assignment_group, priority, target_version, title, story_points
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      // Import stories
      for (const story of stories) {
        const exists = checkStoryExists.get(story.id);
        if (exists) {
          result.storiesSkipped++;
          result.duplicateStories.push(story.id);
        } else {
          // Default to 3 story points (medium size) if not provided
          const storyPoints = story.storyPoints || 3;
          
          insertStory.run(
            story.id,
            result.batchId,
            story.type,
            story.title,
            story.targetVersion,
            story.epic,
            story.sprint,
            story.assignmentGroup,
            storyPoints,
            story.assignee,
            story.state
          );
          result.storiesImported++;
        }
      }

      // Import defects
      for (const defect of defects) {
        const exists = checkDefectExists.get(defect.id);
        if (exists) {
          result.defectsSkipped++;
          result.duplicateDefects.push(defect.id);
        } else {
          // Default to 3 story points (medium size) if not provided
          const storyPoints = defect.storyPoints || 3;
          
          insertDefect.run(
            defect.id,
            result.batchId,
            defect.problemNumber,
            defect.classification,
            defect.severity,
            defect.state,
            defect.assignee,
            defect.assignmentGroup,
            defect.priority,
            defect.targetVersion,
            defect.title,
            storyPoints
          );
          result.defectsImported++;
        }
      }
    });

    // Execute transaction
    transaction();

    return result;
  }

  /**
   * Get all stories
   */
  static getAllStories(): Story[] {
    const stmt = db.prepare(`
      SELECT 
        id, type, title, target_version as targetVersion, epic, sprint,
        assignment_group as assignmentGroup, story_points as storyPoints,
        assignee, state
      FROM stories
      ORDER BY created_at DESC
    `);
    
    return stmt.all() as Story[];
  }

  /**
   * Get all defects
   */
  static getAllDefects(): Defect[] {
    const stmt = db.prepare(`
      SELECT 
        id, problem_number as problemNumber, classification, severity, state,
        assignee, assignment_group as assignmentGroup, priority,
        target_version as targetVersion, title, story_points as storyPoints
      FROM defects
      ORDER BY created_at DESC
    `);
    
    return stmt.all() as Defect[];
  }

  /**
   * Get stories by batch ID
   */
  static getStoriesByBatch(batchId: number): Story[] {
    const stmt = db.prepare(`
      SELECT 
        id, type, title, target_version as targetVersion, epic, sprint,
        assignment_group as assignmentGroup, story_points as storyPoints,
        assignee, state
      FROM stories
      WHERE batch_id = ?
      ORDER BY created_at DESC
    `);
    
    return stmt.all(batchId) as Story[];
  }

  /**
   * Get defects by batch ID
   */
  static getDefectsByBatch(batchId: number): Defect[] {
    const stmt = db.prepare(`
      SELECT 
        id, problem_number as problemNumber, classification, severity, state,
        assignee, assignment_group as assignmentGroup, priority,
        target_version as targetVersion, title, story_points as storyPoints
      FROM defects
      WHERE batch_id = ?
      ORDER BY created_at DESC
    `);
    
    return stmt.all(batchId) as Defect[];
  }

  /**
   * Get all import batches
   */
  static getImportBatches() {
    const stmt = db.prepare(`
      SELECT 
        id, import_date as importDate, stories_count as storiesCount,
        defects_count as defectsCount, metadata
      FROM import_batches
      ORDER BY import_date DESC
    `);
    
    return stmt.all();
  }

  /**
   * Get latest batch ID
   */
  static getLatestBatchId(): number | null {
    const stmt = db.prepare(`
      SELECT id FROM import_batches ORDER BY import_date DESC LIMIT 1
    `);
    
    const result = stmt.get() as { id: number } | undefined;
    return result?.id || null;
  }

  /**
   * Delete a batch and all associated data
   */
  static deleteBatch(batchId: number): boolean {
    const stmt = db.prepare('DELETE FROM import_batches WHERE id = ?');
    const result = stmt.run(batchId);
    return result.changes > 0;
  }

  /**
   * Get database statistics
   */
  static getStatistics() {
    const storiesCount = db.prepare('SELECT COUNT(*) as count FROM stories').get() as { count: number };
    const defectsCount = db.prepare('SELECT COUNT(*) as count FROM defects').get() as { count: number };
    const batchesCount = db.prepare('SELECT COUNT(*) as count FROM import_batches').get() as { count: number };
    
    return {
      totalStories: storiesCount.count,
      totalDefects: defectsCount.count,
      totalBatches: batchesCount.count,
    };
  }

  /**
   * Cache analyzed metrics
   */
  static cacheMetrics(batchId: number, metricType: string, metricData: any): void {
    const stmt = db.prepare(`
      INSERT INTO metrics_cache (batch_id, metric_type, metric_data)
      VALUES (?, ?, ?)
    `);
    
    stmt.run(batchId, metricType, JSON.stringify(metricData));
  }

  /**
   * Get cached metrics
   */
  static getCachedMetrics(batchId: number, metricType: string): any | null {
    const stmt = db.prepare(`
      SELECT metric_data as metricData
      FROM metrics_cache
      WHERE batch_id = ? AND metric_type = ?
      ORDER BY calculated_at DESC
      LIMIT 1
    `);
    
    const result = stmt.get(batchId, metricType) as { metricData: string } | undefined;
    return result ? JSON.parse(result.metricData) : null;
  }

  /**
   * Clear old metrics cache
   */
  static clearOldMetricsCache(daysOld: number = 7): void {
    const stmt = db.prepare(`
      DELETE FROM metrics_cache
      WHERE calculated_at < datetime('now', '-' || ? || ' days')
    `);
    
    stmt.run(daysOld);
  }

  /**
   * Clear all data from database
   */
  static clearAllData(): void {
    // Delete all data from all tables
    db.prepare('DELETE FROM stories').run();
    db.prepare('DELETE FROM defects').run();
    db.prepare('DELETE FROM import_batches').run();
    db.prepare('DELETE FROM metrics_cache').run();
    
    // Reset auto-increment counters
    db.prepare('DELETE FROM sqlite_sequence WHERE name IN (?, ?, ?)').run('stories', 'defects', 'import_batches');
  }
}
