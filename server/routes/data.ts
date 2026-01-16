import express from 'express';
import { storiesRepo } from '../database/repositories/storiesRepository.js';
import { defectsRepo } from '../database/repositories/defectsRepository.js';
import { masterDataRepo } from '../database/repositories/masterDataRepository.js';
import { DataService, Story, Defect } from '../services/dataService.js';

const router = express.Router();

/**
 * Import data (stories and defects)
 * POST /api/data/import
 */
router.post('/import', (req, res) => {
  try {
    const { stories, defects } = req.body as { stories: Story[]; defects: Defect[] };

    if (!stories || !Array.isArray(stories) || stories.length === 0) {
      return res.status(400).json({ error: 'Stories array is required and cannot be empty' });
    }

    if (!defects || !Array.isArray(defects) || defects.length === 0) {
      return res.status(400).json({ error: 'Defects array is required and cannot be empty' });
    }

    // Import data with duplicate detection
    const result = DataService.importData(stories, defects);

    res.json({
      success: true,
      batchId: result.batchId,
      imported: {
        stories: result.storiesImported,
        defects: result.defectsImported,
      },
      skipped: {
        stories: result.storiesSkipped,
        defects: result.defectsSkipped,
      },
      duplicates: {
        stories: result.duplicateStories,
        defects: result.duplicateDefects,
      },
      message: `Imported ${result.storiesImported} stories and ${result.defectsImported} defects. Skipped ${result.storiesSkipped + result.defectsSkipped} duplicates.`,
    });
  } catch (error) {
    console.error('Error importing data:', error);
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
    const stories = DataService.getAllStories();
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
    const defects = DataService.getAllDefects();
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
    const stories = DataService.getAllStories();
    const defects = DataService.getAllDefects();
    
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
 * Get import batches
 * GET /api/data/batches
 */
router.get('/batches', (req, res) => {
  try {
    const batches = DataService.getImportBatches();
    res.json({ batches, count: batches.length });
  } catch (error) {
    console.error('Error fetching batches:', error);
    res.status(500).json({
      error: 'Failed to fetch batches',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Get data by batch ID
 * GET /api/data/batch/:id
 */
router.get('/batch/:id', (req, res) => {
  try {
    const batchId = parseInt(req.params.id);
    
    if (isNaN(batchId)) {
      return res.status(400).json({ error: 'Invalid batch ID' });
    }

    const stories = DataService.getStoriesByBatch(batchId);
    const defects = DataService.getDefectsByBatch(batchId);
    
    res.json({
      batchId,
      stories,
      defects,
      counts: {
        stories: stories.length,
        defects: defects.length,
      },
    });
  } catch (error) {
    console.error('Error fetching batch data:', error);
    res.status(500).json({
      error: 'Failed to fetch batch data',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Delete a batch
 * DELETE /api/data/batch/:id
 */
router.delete('/batch/:id', (req, res) => {
  try {
    const batchId = parseInt(req.params.id);
    
    if (isNaN(batchId)) {
      return res.status(400).json({ error: 'Invalid batch ID' });
    }

    const deleted = DataService.deleteBatch(batchId);
    
    if (deleted) {
      res.json({ success: true, message: `Batch ${batchId} deleted successfully` });
    } else {
      res.status(404).json({ error: 'Batch not found' });
    }
  } catch (error) {
    console.error('Error deleting batch:', error);
    res.status(500).json({
      error: 'Failed to delete batch',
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
    const stats = DataService.getStatistics();
    res.json(stats);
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
    DataService.clearAllData();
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
