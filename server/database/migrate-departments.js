import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '../../data/performance.db');
console.log('Using database:', dbPath);

const db = new Database(dbPath);

try {
  console.log('Running departments migration...');
  
  const migration = fs.readFileSync(
    path.join(__dirname, 'migrations/005_add_departments.sql'),
    'utf8'
  );
  
  db.exec(migration);
  
  console.log('✓ Created departments table');
  console.log('✓ Created team_departments mapping table');
  console.log('✓ Created indexes');
  console.log('✓ Migration completed successfully!');
  
} catch (error) {
  console.error('Migration failed:', error);
  process.exit(1);
} finally {
  db.close();
}
