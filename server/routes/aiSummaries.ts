import express from 'express';
import { db } from '../database/db.js';
import { apiLogger, dbLogger } from '../utils/logger.js';

const router = express.Router();

interface SaveSummaryRequest {
  engineerName?: string;
  teamName?: string;
  summaryType: 'performance_review' | 'work_items';
  summaryContent: string;
}

interface GetSummariesRequest {
  engineerNames?: string[];
  teamNames?: string[];
}

// Save or update AI summary
router.post('/ai-summaries', async (req, res) => {
  try {
    const { engineerName, teamName, summaryType, summaryContent } = req.body as SaveSummaryRequest;

    apiLogger.info('AI summary save request', {
      engineerName,
      teamName,
      summaryType,
      contentLength: summaryContent?.length || 0,
    });

    if ((!engineerName && !teamName) || !summaryType || !summaryContent) {
      apiLogger.warn('Invalid AI summary request: Missing required fields');
      return res.status(400).json({ 
        error: 'Missing required fields: (engineerName OR teamName), summaryType, summaryContent' 
      });
    }

    if (!['performance_review', 'work_items'].includes(summaryType)) {
      apiLogger.warn(`Invalid AI summary type: ${summaryType}`);
      return res.status(400).json({ 
        error: 'Invalid summaryType. Must be "performance_review" or "work_items"' 
      });
    }

    // Determine if this is for an engineer or team
    const isTeam = !!teamName;
    const name = isTeam ? teamName : engineerName;
    const tableName = isTeam ? 'team_ai_summaries' : 'ai_summaries';
    const columnName = isTeam ? 'team_name' : 'engineer_name';

    // Upsert (insert or update) the summary
    dbLogger.info(`Saving AI summary for ${name} (${summaryType}) in ${tableName}`);
    const stmt = db.prepare(`
      INSERT INTO ${tableName} (${columnName}, summary_type, summary_content, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(${columnName}, summary_type) 
      DO UPDATE SET 
        summary_content = excluded.summary_content,
        updated_at = CURRENT_TIMESTAMP
    `);

    stmt.run(name, summaryType, summaryContent);
    dbLogger.info(`✓ AI summary saved for ${name} (${summaryType})`);

    res.json({ 
      success: true,
      message: 'Summary saved successfully',
      [isTeam ? 'teamName' : 'engineerName']: name,
      summaryType
    });

  } catch (error) {
    apiLogger.error('Error saving AI summary', error);
    res.status(500).json({ 
      error: 'Failed to save AI summary',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get AI summaries for one or more engineers/teams
router.post('/ai-summaries/get', async (req, res) => {
  try {
    const { engineerNames, teamNames } = req.body as GetSummariesRequest;

    const result: {
      engineers: Record<string, { performance_review?: string; work_items?: string }>;
      teams: Record<string, { performance_review?: string; work_items?: string }>;
    } = {
      engineers: {},
      teams: {}
    };

    // Get engineer summaries
    if (!teamNames || engineerNames) {
      let query: string;
      let params: any[];

      if (engineerNames && engineerNames.length > 0) {
        const placeholders = engineerNames.map(() => '?').join(',');
        query = `
          SELECT engineer_name, summary_type, summary_content, generated_at, updated_at
          FROM ai_summaries
          WHERE engineer_name IN (${placeholders})
        `;
        params = engineerNames;
      } else {
        query = `
          SELECT engineer_name, summary_type, summary_content, generated_at, updated_at
          FROM ai_summaries
        `;
        params = [];
      }

      const stmt = db.prepare(query);
      const summaries = stmt.all(...params);

      for (const summary of summaries as any[]) {
        if (!result.engineers[summary.engineer_name]) {
          result.engineers[summary.engineer_name] = {};
        }
        const summaryType = summary.summary_type as 'performance_review' | 'work_items';
        result.engineers[summary.engineer_name][summaryType] = summary.summary_content;
      }
    }

    // Get team summaries
    if (teamNames || !engineerNames) {
      let query: string;
      let params: any[];

      if (teamNames && teamNames.length > 0) {
        const placeholders = teamNames.map(() => '?').join(',');
        query = `
          SELECT team_name, summary_type, summary_content, generated_at, updated_at
          FROM team_ai_summaries
          WHERE team_name IN (${placeholders})
        `;
        params = teamNames;
      } else if (!engineerNames) {
        query = `
          SELECT team_name, summary_type, summary_content, generated_at, updated_at
          FROM team_ai_summaries
        `;
        params = [];
      } else {
        params = [];
      }

      if (params !== undefined) {
        const stmt = db.prepare(query!);
        const summaries = stmt.all(...params);

        for (const summary of summaries as any[]) {
          if (!result.teams[summary.team_name]) {
            result.teams[summary.team_name] = {};
          }
          const summaryType = summary.summary_type as 'performance_review' | 'work_items';
          result.teams[summary.team_name][summaryType] = summary.summary_content;
        }
      }
    }

    // Backward compatibility: if only engineers requested, return old format
    if (!teamNames && engineerNames) {
      res.json({ summaries: result.engineers });
    } else {
      res.json(result);
    }

  } catch (error) {
    console.error('Error fetching AI summaries:', error);
    res.status(500).json({ 
      error: 'Failed to fetch AI summaries',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete AI summary
router.delete('/ai-summaries/:engineerName/:summaryType', async (req, res) => {
  try {
    const { engineerName, summaryType } = req.params;

    if (!['performance_review', 'work_items'].includes(summaryType)) {
      return res.status(400).json({ 
        error: 'Invalid summaryType. Must be "performance_review" or "work_items"' 
      });
    }

    const stmt = db.prepare(`
      DELETE FROM ai_summaries 
      WHERE engineer_name = ? AND summary_type = ?
    `);

    const result = stmt.run(engineerName, summaryType);

    if (result.changes === 0) {
      return res.status(404).json({ 
        error: 'Summary not found' 
      });
    }

    res.json({ 
      success: true,
      message: 'Summary deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting AI summary:', error);
    res.status(500).json({ 
      error: 'Failed to delete AI summary',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export { router as aiSummariesRouter };
