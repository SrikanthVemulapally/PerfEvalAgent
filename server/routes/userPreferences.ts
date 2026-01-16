import express from 'express';
import { db } from '../database/db';

const router = express.Router();

// Get user preference
router.get('/user-preferences/:key', (req, res) => {
  try {
    const { key } = req.params;
    const userId = 'default_user'; // For now, using a default user
    const stmt = db.prepare(`
      SELECT preference_value 
      FROM user_preferences 
      WHERE user_id = ? AND preference_key = ?
    `);
    
    const result = stmt.get(userId, key) as { preference_value: string } | undefined;
    
    if (result) {
      res.json({ 
        key,
        value: JSON.parse(result.preference_value)
      });
    } else {
      res.json({ 
        key,
        value: null
      });
    }
  } catch (error) {
    console.error('Error fetching user preference:', error);
    res.status(500).json({ error: 'Failed to fetch preference' });
  }
});

// Save user preference
router.post('/user-preferences', (req, res) => {
  try {
    const { key, value } = req.body;
    const userId = 'default_user'; // For now, using a default user
    
    if (!key) {
      return res.status(400).json({ error: 'Preference key is required' });
    }
    
    const stmt = db.prepare(`
      INSERT INTO user_preferences (user_id, preference_key, preference_value, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id, preference_key) 
      DO UPDATE SET 
        preference_value = excluded.preference_value,
        updated_at = CURRENT_TIMESTAMP
    `);
    
    stmt.run(userId, key, JSON.stringify(value));
    
    res.json({ 
      success: true,
      key,
      value
    });
  } catch (error) {
    console.error('Error saving user preference:', error);
    res.status(500).json({ error: 'Failed to save preference' });
  }
});

// Delete user preference
router.delete('/user-preferences/:key', (req, res) => {
  try {
    const { key } = req.params;
    const userId = 'default_user'; // For now, using a default user
    
    const stmt = db.prepare(`
      DELETE FROM user_preferences 
      WHERE user_id = ? AND preference_key = ?
    `);
    
    stmt.run(userId, key);
    
    res.json({ 
      success: true,
      key
    });
  } catch (error) {
    console.error('Error deleting user preference:', error);
    res.status(500).json({ error: 'Failed to delete preference' });
  }
});

export default router;
