import express from 'express';
import { db } from '../database/db.js';

const router = express.Router();

// Get saved summary
router.get('/saved-summaries/:summaryKey/:summaryType', (req, res) => {
  try {
    const { summaryKey, summaryType } = req.params;
    const userId = 'default_user';
    
    const stmt = db.prepare(`
      SELECT summary_data, updated_at
      FROM release_summaries
      WHERE user_id = ? AND summary_key = ? AND summary_type = ?
    `);
    
    const result = stmt.get(userId, summaryKey, summaryType) as { summary_data: string; updated_at: string } | undefined;
    
    if (result) {
      res.json({
        success: true,
        data: JSON.parse(result.summary_data),
        updatedAt: result.updated_at
      });
    } else {
      res.json({
        success: false,
        data: null
      });
    }
  } catch (error) {
    console.error('Error fetching saved summary:', error);
    res.status(500).json({ error: 'Failed to fetch saved summary' });
  }
});

// Get all saved summaries for a type
router.get('/saved-summaries/:summaryType', (req, res) => {
  try {
    const { summaryType } = req.params;
    const userId = 'default_user';
    
    const stmt = db.prepare(`
      SELECT summary_key, summary_data, updated_at
      FROM release_summaries
      WHERE user_id = ? AND summary_type = ?
      ORDER BY updated_at DESC
    `);
    
    const results = stmt.all(userId, summaryType) as Array<{ summary_key: string; summary_data: string; updated_at: string }>;
    
    const summaries: Record<string, any> = {};
    results.forEach(row => {
      summaries[row.summary_key] = JSON.parse(row.summary_data);
    });
    
    res.json({
      success: true,
      summaries
    });
  } catch (error) {
    console.error('Error fetching saved summaries:', error);
    res.status(500).json({ error: 'Failed to fetch saved summaries' });
  }
});

// Save summary
router.post('/saved-summaries', (req, res) => {
  try {
    const { summaryKey, summaryType, summaryData } = req.body;
    const userId = 'default_user';
    
    if (!summaryKey || !summaryType || !summaryData) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const stmt = db.prepare(`
      INSERT INTO release_summaries (user_id, summary_key, summary_type, summary_data, updated_at)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id, summary_key, summary_type)
      DO UPDATE SET
        summary_data = excluded.summary_data,
        updated_at = CURRENT_TIMESTAMP
    `);
    
    stmt.run(userId, summaryKey, summaryType, JSON.stringify(summaryData));
    
    res.json({
      success: true,
      message: 'Summary saved successfully'
    });
  } catch (error) {
    console.error('Error saving summary:', error);
    res.status(500).json({ error: 'Failed to save summary' });
  }
});

// Delete summary
router.delete('/saved-summaries/:summaryKey/:summaryType', (req, res) => {
  try {
    const { summaryKey, summaryType } = req.params;
    const userId = 'default_user';
    
    const stmt = db.prepare(`
      DELETE FROM release_summaries
      WHERE user_id = ? AND summary_key = ? AND summary_type = ?
    `);
    
    stmt.run(userId, summaryKey, summaryType);
    
    res.json({
      success: true,
      message: 'Summary deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting summary:', error);
    res.status(500).json({ error: 'Failed to delete summary' });
  }
});

export default router;
