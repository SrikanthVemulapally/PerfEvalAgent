import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Use the same database path as the server
const dbPath = path.join(__dirname, '../../data/performance.db');
const db = new Database(dbPath);

console.log(`Using database: ${dbPath}`);
console.log('Running release_summaries migration...');

try {
  // Read and execute the migration SQL
  const migrationSQL = fs.readFileSync(
    path.join(__dirname, 'migrations', '004_add_release_summaries.sql'),
    'utf8'
  );

  // Execute the migration
  db.exec(migrationSQL);
  
  console.log('✓ Created release_summaries table');
  console.log('✓ Created indexes');
  console.log('✓ Migration completed successfully!');
} catch (error) {
  console.error('Migration failed:', error);
  process.exit(1);
} finally {
  db.close();
}
