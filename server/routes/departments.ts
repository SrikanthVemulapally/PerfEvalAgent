import express from 'express';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();
const dbPath = path.join(__dirname, '../../data/performance.db');

interface Department {
  id: number;
  name: string;
  description?: string;
  color: string;
  teams: string[];
}

// Get all departments with their teams
router.get('/departments', (req, res) => {
  try {
    const db = new Database(dbPath, { readonly: true });
    
    const departments = db.prepare(`
      SELECT id, name, description, color, created_at, updated_at
      FROM departments
      ORDER BY name
    `).all() as any[];
    
    const result = departments.map(dept => {
      const teams = db.prepare(`
        SELECT team_name
        FROM team_departments
        WHERE department_id = ?
        ORDER BY team_name
      `).all(dept.id) as any[];
      
      return {
        ...dept,
        teams: teams.map(t => t.team_name)
      };
    });
    
    db.close();
    res.json(result);
  } catch (error) {
    console.error('Error fetching departments:', error);
    res.status(500).json({ error: 'Failed to fetch departments' });
  }
});

// Create a new department
router.post('/departments', (req, res) => {
  try {
    const { name, description, color } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Department name is required' });
    }
    
    const db = new Database(dbPath);
    
    const result = db.prepare(`
      INSERT INTO departments (name, description, color)
      VALUES (?, ?, ?)
    `).run(name, description || null, color || '#3B82F6');
    
    const newDept = db.prepare(`
      SELECT id, name, description, color
      FROM departments
      WHERE id = ?
    `).get(result.lastInsertRowid) as any;
    
    db.close();
    res.json({ ...newDept, teams: [] });
  } catch (error: any) {
    console.error('Error creating department:', error);
    if (error.message?.includes('UNIQUE constraint')) {
      res.status(400).json({ error: 'Department name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create department' });
    }
  }
});

// Update a department
router.put('/departments/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, color } = req.body;
    
    const db = new Database(dbPath);
    
    db.prepare(`
      UPDATE departments
      SET name = ?, description = ?, color = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(name, description || null, color, id);
    
    const updated = db.prepare(`
      SELECT id, name, description, color
      FROM departments
      WHERE id = ?
    `).get(id) as any;
    
    const teams = db.prepare(`
      SELECT team_name
      FROM team_departments
      WHERE department_id = ?
    `).all(id) as any[];
    
    db.close();
    res.json({ ...updated, teams: teams.map(t => t.team_name) });
  } catch (error: any) {
    console.error('Error updating department:', error);
    if (error.message?.includes('UNIQUE constraint')) {
      res.status(400).json({ error: 'Department name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to update department' });
    }
  }
});

// Delete a department
router.delete('/departments/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = new Database(dbPath);
    
    db.prepare('DELETE FROM departments WHERE id = ?').run(id);
    
    db.close();
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting department:', error);
    res.status(500).json({ error: 'Failed to delete department' });
  }
});

// Assign teams to a department
router.post('/departments/:id/teams', (req, res) => {
  try {
    const { id } = req.params;
    const { teams } = req.body as { teams: string[] };
    
    if (!Array.isArray(teams)) {
      return res.status(400).json({ error: 'Teams must be an array' });
    }
    
    const db = new Database(dbPath);
    
    // Remove existing team assignments for this department
    db.prepare('DELETE FROM team_departments WHERE department_id = ?').run(id);
    
    // Add new team assignments
    const insert = db.prepare(`
      INSERT OR REPLACE INTO team_departments (team_name, department_id)
      VALUES (?, ?)
    `);
    
    for (const team of teams) {
      insert.run(team, id);
    }
    
    db.close();
    res.json({ success: true, teams });
  } catch (error) {
    console.error('Error assigning teams:', error);
    res.status(500).json({ error: 'Failed to assign teams' });
  }
});

// Get unassigned teams
router.get('/departments/unassigned-teams', async (req, res) => {
  try {
    // Get all teams from the data API (CSV-based data)
    const dataResponse = await fetch('http://localhost:3001/api/data/stories');
    if (!dataResponse.ok) {
      throw new Error('Failed to fetch stories data');
    }
    
    const data = await dataResponse.json();
    const stories = data.stories || [];
    const allTeams = Array.from(new Set(
      stories
        .map((s: any) => s.assignmentGroup)
        .filter((team: string) => team && team.trim() !== '')
    )).sort();
    
    // Get assigned teams from database
    const db = new Database(dbPath, { readonly: true });
    const assignedTeams = db.prepare(`
      SELECT DISTINCT team_name
      FROM team_departments
    `).all() as any[];
    db.close();
    
    const assignedSet = new Set(assignedTeams.map(t => t.team_name));
    const unassigned = allTeams.filter(team => !assignedSet.has(team));
    
    res.json(unassigned);
  } catch (error) {
    console.error('Error fetching unassigned teams:', error);
    res.status(500).json({ error: 'Failed to fetch unassigned teams' });
  }
});

export { router as departmentsRouter };
