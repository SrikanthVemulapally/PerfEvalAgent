import express from 'express';
import { storiesRepo, type StoryInput } from '../database/repositories/storiesRepository.js';
import { defectsRepo, type DefectInput } from '../database/repositories/defectsRepository.js';
import { masterDataRepo } from '../database/repositories/masterDataRepository.js';
import { db } from '../database/db.js';
import { apiLogger, dbLogger } from '../utils/logger.js';

const router = express.Router();

/**
 * Import data (stories and defects)
 * POST /api/data/import
 */
router.post('/import', (req, res) => {
  const startTime = Date.now();
  
  try {
    const { stories, defects } = req.body as { stories: StoryInput[]; defects: DefectInput[] };

    apiLogger.info('Data import request received', {
      storiesCount: stories?.length || 0,
      defectsCount: defects?.length || 0,
    });

    if (!stories || !Array.isArray(stories)) {
      apiLogger.warn('Invalid import request: Stories array missing or invalid');
      return res.status(400).json({ error: 'Stories array is required' });
    }

    if (!defects || !Array.isArray(defects)) {
      apiLogger.warn('Invalid import request: Defects array missing or invalid');
      return res.status(400).json({ error: 'Defects array is required' });
    }

    // Import stories and defects
    dbLogger.info(`Importing ${stories.length} stories to database...`);
    const storiesResult = storiesRepo.saveStories(stories);
    dbLogger.info(`✓ Imported ${storiesResult.count} stories successfully`);

    dbLogger.info(`Importing ${defects.length} defects to database...`);
    const defectsResult = defectsRepo.saveDefects(defects);
    dbLogger.info(`✓ Imported ${defectsResult.count} defects successfully`);

    const duration = Date.now() - startTime;
    const response = {
      success: true,
      imported: {
        stories: storiesResult.count,
        defects: defectsResult.count,
      },
      message: `Imported ${storiesResult.count} stories and ${defectsResult.count} defects successfully`,
      duration: `${duration}ms`,
    };

    apiLogger.info(`Data import completed successfully in ${duration}ms`, {
      stories: storiesResult.count,
      defects: defectsResult.count,
    });

    res.json(response);
  } catch (error) {
    const duration = Date.now() - startTime;
    apiLogger.error('Error importing data', {
      error: error instanceof Error ? error.message : 'Unknown error',
      duration: `${duration}ms`,
    });
    
    res.status(500).json({
      error: 'Failed to import data',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Get all stories
 * GET /api/data/stories
 */
router.get('/stories', (req, res) => {
  try {
    const stories = storiesRepo.getAllStories();
    res.json({ stories, count: stories.length });
  } catch (error) {
    console.error('Error fetching stories:', error);
    res.status(500).json({
      error: 'Failed to fetch stories',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Get all defects
 * GET /api/data/defects
 */
router.get('/defects', (req, res) => {
  try {
    const defects = defectsRepo.getAllDefects();
    res.json({ defects, count: defects.length });
  } catch (error) {
    console.error('Error fetching defects:', error);
    res.status(500).json({
      error: 'Failed to fetch defects',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Get all data (stories and defects)
 * GET /api/data/all
 */
router.get('/all', (req, res) => {
  try {
    const stories = storiesRepo.getAllStories();
    const defects = defectsRepo.getAllDefects();
    
    res.json({
      stories,
      defects,
      counts: {
        stories: stories.length,
        defects: defects.length,
      },
    });
  } catch (error) {
    console.error('Error fetching data:', error);
    res.status(500).json({
      error: 'Failed to fetch data',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Get all teams
 * GET /api/data/teams
 */
router.get('/teams', (req, res) => {
  try {
    const teams = masterDataRepo.getAllTeams();
    res.json({ teams, count: teams.length });
  } catch (error) {
    console.error('Error fetching teams:', error);
    res.status(500).json({
      error: 'Failed to fetch teams',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Get all engineers
 * GET /api/data/engineers
 */
router.get('/engineers', (req, res) => {
  try {
    const engineers = masterDataRepo.getAllEngineers();
    res.json({ engineers, count: engineers.length });
  } catch (error) {
    console.error('Error fetching engineers:', error);
    res.status(500).json({
      error: 'Failed to fetch engineers',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Get all sprints
 * GET /api/data/sprints
 */
router.get('/sprints', (req, res) => {
  try {
    const sprints = masterDataRepo.getAllSprints();
    res.json({ sprints, count: sprints.length });
  } catch (error) {
    console.error('Error fetching sprints:', error);
    res.status(500).json({
      error: 'Failed to fetch sprints',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Get all versions
 * GET /api/data/versions
 */
router.get('/versions', (req, res) => {
  try {
    const versions = masterDataRepo.getAllVersions();
    res.json({ versions, count: versions.length });
  } catch (error) {
    console.error('Error fetching versions:', error);
    res.status(500).json({
      error: 'Failed to fetch versions',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Update team display name
 * PUT /api/data/teams/:originalName
 */
router.put('/teams/:originalName', (req, res) => {
  try {
    const { originalName } = req.params;
    const { displayName } = req.body;

    if (!displayName) {
      return res.status(400).json({ error: 'Display name is required' });
    }

    masterDataRepo.updateTeamDisplayName(originalName, displayName);
    res.json({ success: true, message: 'Team display name updated' });
  } catch (error) {
    console.error('Error updating team:', error);
    res.status(500).json({
      error: 'Failed to update team',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Get database statistics
 * GET /api/data/stats
 */
router.get('/stats', (req, res) => {
  try {
    const storiesCount = storiesRepo.getCount();
    const defectsCount = defectsRepo.getCount();
    const teams = masterDataRepo.getAllTeams();
    const engineers = masterDataRepo.getAllEngineers();
    const sprints = masterDataRepo.getAllSprints();

    res.json({
      stories: storiesCount,
      defects: defectsCount,
      teams: teams.length,
      engineers: engineers.length,
      sprints: sprints.length,
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({
      error: 'Failed to fetch statistics',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Clear all data from database
 * DELETE /api/data/clear
 */
router.delete('/clear', (req, res) => {
  try {
    // Delete in correct order to avoid foreign key constraints
    // First delete child tables (stories and defects reference other tables)
    db.prepare('DELETE FROM stories').run();
    db.prepare('DELETE FROM defects').run();
    
    // Then delete parent tables
    db.prepare('DELETE FROM engineers').run();
    db.prepare('DELETE FROM teams').run();
    db.prepare('DELETE FROM sprints').run();
    db.prepare('DELETE FROM target_versions').run();
    
    console.log('✓ All data cleared from database');
    
    res.json({ 
      success: true, 
      message: 'All data cleared successfully' 
    });
  } catch (error) {
    console.error('Error clearing data:', error);
    res.status(500).json({
      error: 'Failed to clear data',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export { router as dataRouter };
