// Manual migration script to add team_ai_summaries table
// Run this if you need to apply the migration without restarting the server

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '../../data/performance.db');
const db = new Database(dbPath);

console.log('Running team_ai_summaries migration...');

try {
  // Create team_ai_summaries table
  db.exec(`
    CREATE TABLE IF NOT EXISTS team_ai_summaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_name TEXT NOT NULL,
      summary_type TEXT NOT NULL CHECK(summary_type IN ('performance_review', 'work_items')),
      summary_content TEXT NOT NULL,
      generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(team_name, summary_type)
    );
  `);
  
  console.log('✓ Created team_ai_summaries table');
  
  // Create indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_team_ai_summaries_team ON team_ai_summaries(team_name);
    CREATE INDEX IF NOT EXISTS idx_team_ai_summaries_type ON team_ai_summaries(summary_type);
  `);
  
  console.log('✓ Created indexes');
  console.log('✓ Migration completed successfully!');
  
} catch (error) {
  console.error('Migration failed:', error);
  process.exit(1);
} finally {
  db.close();
}
