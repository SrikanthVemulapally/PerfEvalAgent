# Database Implementation - SQLite Local Storage

## Overview

The application now uses **SQLite** as a local database for persistent data storage with automatic duplicate detection and prevention. This replaces the browser localStorage approach with a more robust, server-side solution.

## Key Features

### ✅ **Persistent Storage**
- All data stored in local SQLite database file
- Survives server restarts
- No external database server required
- Fast, lightweight, and reliable

### ✅ **Duplicate Detection**
- Automatic detection of duplicate stories and defects
- Skips duplicates during import
- Reports skipped items to user
- Prevents data redundancy

### ✅ **Batch Tracking**
- Each import creates a new batch
- Track import history
- View data by batch
- Delete old batches

### ✅ **Metrics Caching**
- Cache calculated metrics for performance
- Automatic cache invalidation
- Reduces computation time

## Architecture

### Database Schema

```sql
-- Import batches table
CREATE TABLE import_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  import_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  stories_count INTEGER NOT NULL,
  defects_count INTEGER NOT NULL,
  metadata TEXT
);

-- Stories table
CREATE TABLE stories (
  id TEXT PRIMARY KEY,
  batch_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  target_version TEXT,
  epic TEXT,
  sprint TEXT,
  assignment_group TEXT,
  story_points REAL DEFAULT 0,
  assignee TEXT,
  state TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (batch_id) REFERENCES import_batches(id) ON DELETE CASCADE
);

-- Defects table
CREATE TABLE defects (
  id TEXT PRIMARY KEY,
  batch_id INTEGER NOT NULL,
  problem_number TEXT,
  classification TEXT,
  severity TEXT,
  state TEXT,
  assignee TEXT,
  assignment_group TEXT,
  priority TEXT,
  target_version TEXT,
  title TEXT,
  story_points REAL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (batch_id) REFERENCES import_batches(id) ON DELETE CASCADE
);

-- Metrics cache table
CREATE TABLE metrics_cache (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id INTEGER NOT NULL,
  metric_type TEXT NOT NULL,
  metric_data TEXT NOT NULL,
  calculated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (batch_id) REFERENCES import_batches(id) ON DELETE CASCADE
);
```

### Indexes

Performance indexes on frequently queried columns:
- `batch_id` for all tables
- `assignee` for stories and defects
- `target_version` for stories and defects
- `assignment_group` for stories and defects

## API Endpoints

### Import Data
```
POST /api/data/import
Body: { stories: Story[], defects: Defect[] }
Response: {
  success: true,
  batchId: number,
  imported: { stories: number, defects: number },
  skipped: { stories: number, defects: number },
  duplicates: { stories: string[], defects: string[] },
  message: string
}
```

### Get All Data
```
GET /api/data/all
Response: {
  stories: Story[],
  defects: Defect[],
  counts: { stories: number, defects: number }
}
```

### Get Stories Only
```
GET /api/data/stories
Response: { stories: Story[], count: number }
```

### Get Defects Only
```
GET /api/data/defects
Response: { defects: Defect[], count: number }
```

### Get Import Batches
```
GET /api/data/batches
Response: { batches: Batch[], count: number }
```

### Get Data by Batch
```
GET /api/data/batch/:id
Response: {
  batchId: number,
  stories: Story[],
  defects: Defect[],
  counts: { stories: number, defects: number }
}
```

### Delete Batch
```
DELETE /api/data/batch/:id
Response: { success: true, message: string }
```

### Get Statistics
```
GET /api/data/stats
Response: {
  totalStories: number,
  totalDefects: number,
  totalBatches: number
}
```

## Duplicate Detection Logic

### How It Works

1. **Check Existence**: Before inserting, check if ID already exists
2. **Skip Duplicates**: If exists, skip and add to duplicate list
3. **Track Skipped**: Count and report skipped items
4. **Return Details**: Provide list of duplicate IDs to user

### Example Flow

```typescript
// Import 100 stories, 20 defects
// 5 stories already exist, 2 defects already exist

Result:
{
  imported: { stories: 95, defects: 18 },
  skipped: { stories: 5, defects: 2 },
  duplicates: {
    stories: ['STRY123', 'STRY456', ...],
    defects: ['DEF789', 'DEF012']
  }
}
```

## File Structure

```
server/
├── database/
│   └── db.ts                 # Database initialization
├── services/
│   └── dataService.ts        # Data operations & duplicate detection
└── routes/
    └── data.ts               # API endpoints

data/
└── performance.db            # SQLite database file (auto-created)
```

## Usage Examples

### Import Data

```typescript
// Frontend
const response = await fetch('/api/data/import', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ stories, defects })
});

const result = await response.json();
console.log(`Imported: ${result.imported.stories} stories`);
console.log(`Skipped: ${result.skipped.stories} duplicates`);
```

### Get All Data

```typescript
const response = await fetch('/api/data/all');
const { stories, defects } = await response.json();
```

### View Import History

```typescript
const response = await fetch('/api/data/batches');
const { batches } = await response.json();

batches.forEach(batch => {
  console.log(`Batch ${batch.id}: ${batch.storiesCount} stories`);
  console.log(`Imported: ${new Date(batch.importDate).toLocaleString()}`);
});
```

## Benefits

### 1. **Data Integrity**
- Primary key constraints prevent duplicates
- Foreign key relationships maintain consistency
- Transactions ensure atomic operations

### 2. **Performance**
- Indexed queries for fast lookups
- Efficient duplicate checking
- Metrics caching reduces computation

### 3. **Scalability**
- Handles large datasets efficiently
- Batch operations for bulk imports
- Optimized query performance

### 4. **Reliability**
- ACID compliance
- Automatic rollback on errors
- Data persistence across restarts

### 5. **Simplicity**
- No external database server
- Single file storage
- Easy backup and restore

## Migration from localStorage

### Before (localStorage)
```typescript
// Save data
localStorage.setItem('stories', JSON.stringify(stories));

// Load data
const stories = JSON.parse(localStorage.getItem('stories'));
```

### After (SQLite Database)
```typescript
// Import data
await fetch('/api/data/import', {
  method: 'POST',
  body: JSON.stringify({ stories, defects })
});

// Load data
const response = await fetch('/api/data/all');
const { stories, defects } = await response.json();
```

## Database Location

```
data/performance.db
```

The database file is automatically created in the `data/` directory on first run.

## Backup & Restore

### Backup
```bash
# Copy the database file
cp data/performance.db data/performance_backup_$(date +%Y%m%d).db
```

### Restore
```bash
# Replace with backup
cp data/performance_backup_20241118.db data/performance.db
```

## Maintenance

### Clear Old Metrics Cache
```typescript
// Clear cache older than 7 days
DataService.clearOldMetricsCache(7);
```

### Delete Old Batches
```typescript
// Delete specific batch
await fetch('/api/data/batch/123', { method: 'DELETE' });
```

### View Statistics
```typescript
const response = await fetch('/api/data/stats');
const stats = await response.json();
console.log(`Total stories: ${stats.totalStories}`);
```

## Error Handling

### Import Errors
- Invalid data format → 400 Bad Request
- Database error → 500 Internal Server Error
- Empty arrays → 400 Bad Request

### Query Errors
- Invalid batch ID → 400 Bad Request
- Batch not found → 404 Not Found
- Database error → 500 Internal Server Error

## Performance Considerations

### Indexes
All frequently queried columns are indexed for optimal performance:
- Batch lookups: O(log n)
- Assignee queries: O(log n)
- Version filtering: O(log n)

### Transactions
All imports use transactions for:
- Atomic operations
- Rollback on error
- Consistent state

### Caching
Metrics are cached to avoid recalculation:
- First calculation: Computed and cached
- Subsequent requests: Retrieved from cache
- Cache invalidation: Automatic on new imports

## Security

### SQL Injection Prevention
- Prepared statements for all queries
- Parameter binding
- No string concatenation

### Data Validation
- Type checking on import
- Required field validation
- Foreign key constraints

## Troubleshooting

### Database Locked
**Cause**: Another process accessing the database
**Solution**: Close other connections, restart server

### Import Fails
**Cause**: Invalid data format
**Solution**: Check data structure matches schema

### Slow Queries
**Cause**: Missing indexes or large dataset
**Solution**: Verify indexes exist, consider pagination

### Disk Space
**Cause**: Large database file
**Solution**: Delete old batches, vacuum database

## Future Enhancements

Potential improvements:
- [ ] Pagination for large datasets
- [ ] Full-text search
- [ ] Data export functionality
- [ ] Automated backups
- [ ] Query optimization
- [ ] Database compression

## Summary

The SQLite database implementation provides:

✅ **Persistent storage** - Data survives restarts
✅ **Duplicate detection** - Automatic skip of duplicates
✅ **Batch tracking** - Import history and management
✅ **Performance** - Indexed queries and caching
✅ **Reliability** - ACID compliance and transactions
✅ **Simplicity** - No external database required

All while maintaining the same user experience with enhanced data integrity and performance!
