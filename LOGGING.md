# Logging System Documentation

## Overview
Comprehensive logging system for debugging and monitoring the Performance Evaluation Agent when hosted on a server.

---

## Log Files

### Location
```
logs/
├── app.log          # All application logs
├── error.log        # Error logs only
├── api.log          # API request/response logs
└── database.log     # Database operation logs
```

### Log Levels
- **INFO**: General information (requests, operations, success)
- **WARN**: Warnings (invalid requests, missing data)
- **ERROR**: Errors (failures, exceptions)
- **DEBUG**: Debug information (development only)

---

## Log Format

```
[2025-11-26T10:50:00.123Z] [INFO] [API] POST /api/data/import
Data: {
  "storiesCount": 150,
  "defectsCount": 45
}
```

**Format:**
```
[Timestamp] [Level] [Category] Message
Data: { JSON data if applicable }
```

---

## Viewing Logs

### Method 1: Direct File Access (SSH/Server)
```bash
# View last 100 lines of app log
tail -n 100 logs/app.log

# Follow log in real-time
tail -f logs/app.log

# View error log
cat logs/error.log

# View API requests
tail -n 50 logs/api.log

# View database operations
tail -n 50 logs/database.log

# Search for specific engineer
grep "Anbarasu" logs/app.log

# Search for errors
grep "ERROR" logs/app.log

# View logs from last hour
find logs/ -name "*.log" -mmin -60 -exec tail -n 50 {} \;
```

### Method 2: API Endpoints

#### List All Log Files
```bash
GET /api/logs
```

**Response:**
```json
{
  "files": [
    {
      "name": "app.log",
      "size": 1048576,
      "modified": "2025-11-26T10:50:00.000Z",
      "path": "/api/logs/app.log"
    },
    {
      "name": "error.log",
      "size": 2048,
      "modified": "2025-11-26T10:45:00.000Z",
      "path": "/api/logs/error.log"
    }
  ]
}
```

#### View Log File Content
```bash
# Get last 100 lines (default)
GET /api/logs/app.log

# Get last 500 lines
GET /api/logs/app.log?lines=500

# Get first 100 lines
GET /api/logs/app.log?lines=100&tail=false
```

**Response:**
```json
{
  "filename": "app.log",
  "totalLines": 5000,
  "returnedLines": 100,
  "content": "[2025-11-26T10:50:00.123Z] [INFO] [API] ..."
}
```

#### Download Log File
```bash
GET /api/logs/app.log/download
```

#### Clear Log File
```bash
DELETE /api/logs/app.log
```

---

## What Gets Logged

### Server Startup
```
[INFO] [APP] Starting Performance Evaluation Agent Server
[INFO] [APP] Environment: production
[INFO] [APP] Port: 3001
[INFO] [APP] Initializing database...
[INFO] [APP] ✓ Database initialized successfully
[INFO] [APP] ✓ Server running on http://localhost:3001
```

### Data Import
```
[INFO] [API] → POST /api/data/import
[INFO] [API] Data import request received
Data: {
  "storiesCount": 150,
  "defectsCount": 45
}
[INFO] [DATABASE] Importing 150 stories to database...
[INFO] [DATABASE] ✓ Imported 150 stories successfully
[INFO] [DATABASE] Importing 45 defects to database...
[INFO] [DATABASE] ✓ Imported 45 defects successfully
[INFO] [API] Data import completed successfully in 1234ms
Data: {
  "stories": 150,
  "defects": 45
}
[INFO] [API] ← POST /api/data/import - 200 (1234ms)
```

### AI Summary Generation
```
[INFO] [API] → POST /api/ai-summaries
[INFO] [API] AI summary save request
Data: {
  "engineerName": "Anbarasu KA",
  "summaryType": "work_items",
  "contentLength": 5432
}
[INFO] [DATABASE] Saving AI summary for Anbarasu KA (work_items)
[INFO] [DATABASE] ✓ AI summary saved for Anbarasu KA (work_items)
[INFO] [API] ← POST /api/ai-summaries - 200 (123ms)
```

### Errors
```
[ERROR] [API] Error importing data
Data: {
  "error": "SQLITE_CONSTRAINT: UNIQUE constraint failed",
  "duration": "456ms"
}
[ERROR] [API] Error in POST /api/data/import
Data: {
  "error": "Failed to import data",
  "stack": "Error: SQLITE_CONSTRAINT...",
  "body": { ... }
}
```

### API Requests
```
[INFO] [API] → GET /api/data/all
Data: {
  "query": {},
  "ip": "::1",
  "userAgent": "Mozilla/5.0..."
}
[INFO] [API] ← GET /api/data/all - 200 (45ms)
```

---

## Log Rotation

### Automatic Rotation
- Logs older than **7 days** are automatically archived
- Archived logs: `app.log.2025-11-19`
- Archived logs older than **30 days** are deleted

### Manual Rotation
```bash
# Rotate logs manually
mv logs/app.log logs/app.log.$(date +%Y-%m-%d)
touch logs/app.log
```

---

## Debugging Common Issues

### Issue: Data Not Importing

**Check logs:**
```bash
# Look for import errors
grep "import" logs/api.log | tail -n 20

# Check database errors
grep "ERROR" logs/database.log

# View full import flow
grep "POST /api/data/import" logs/app.log -A 20
```

**Expected logs:**
```
✓ Data import request received
✓ Importing X stories to database...
✓ Imported X stories successfully
✓ Data import completed successfully
```

**Error indicators:**
```
✗ Invalid import request
✗ Error importing data
✗ Failed to save to database
```

### Issue: AI Summary Not Saving

**Check logs:**
```bash
# Look for AI summary operations
grep "ai-summaries" logs/api.log | tail -n 20

# Check for errors
grep "AI summary" logs/error.log
```

**Expected logs:**
```
✓ AI summary save request
✓ Saving AI summary for [Engineer] ([Type])
✓ AI summary saved successfully
```

### Issue: Server Not Responding

**Check logs:**
```bash
# Check if server started
grep "Server running" logs/app.log | tail -n 1

# Check for crashes
grep "ERROR" logs/app.log | tail -n 20

# Check for uncaught exceptions
grep "Uncaught" logs/app.log
```

---

## Log Analysis Commands

### Count Requests by Endpoint
```bash
grep "→" logs/api.log | awk '{print $5}' | sort | uniq -c | sort -rn
```

### Count Errors
```bash
grep "ERROR" logs/app.log | wc -l
```

### Average Response Time
```bash
grep "←" logs/api.log | grep -oP '\(\d+ms\)' | sed 's/[()]//g' | sed 's/ms//' | awk '{sum+=$1; count++} END {print sum/count "ms"}'
```

### Most Active Engineers
```bash
grep "engineerName" logs/api.log | grep -oP '"engineerName":"[^"]*"' | sort | uniq -c | sort -rn
```

### Failed Requests
```bash
grep "← .* - 5[0-9][0-9]" logs/api.log
```

---

## Production Monitoring

### Real-Time Monitoring
```bash
# Monitor all logs
tail -f logs/app.log

# Monitor errors only
tail -f logs/error.log

# Monitor API requests
tail -f logs/api.log | grep "→"

# Monitor specific engineer
tail -f logs/app.log | grep "Anbarasu"
```

### Daily Log Summary
```bash
#!/bin/bash
echo "=== Daily Log Summary ==="
echo "Date: $(date)"
echo ""
echo "Total Requests: $(grep "→" logs/api.log | wc -l)"
echo "Errors: $(grep "ERROR" logs/error.log | wc -l)"
echo "Data Imports: $(grep "Data import completed" logs/api.log | wc -l)"
echo "AI Summaries Generated: $(grep "AI summary saved" logs/database.log | wc -l)"
echo ""
echo "Top Endpoints:"
grep "→" logs/api.log | awk '{print $5}' | sort | uniq -c | sort -rn | head -5
```

---

## Troubleshooting

### Logs Not Being Created
**Check:**
1. Directory exists: `ls -la logs/`
2. Permissions: `chmod 755 logs/`
3. Disk space: `df -h`

### Logs Too Large
**Solution:**
```bash
# Clear old logs
find logs/ -name "*.log" -mtime +7 -delete

# Clear specific log
> logs/app.log
```

### Missing Log Entries
**Check:**
1. Server is running: `ps aux | grep node`
2. Logger is initialized: `grep "Starting" logs/app.log`
3. Middleware is registered: Check server startup logs

---

## Best Practices

### For Development
- Use `tail -f logs/app.log` for real-time debugging
- Check error.log first when something fails
- Use grep to filter specific operations

### For Production
- Set up log rotation (7 days)
- Monitor error.log regularly
- Archive logs before clearing
- Use log analysis scripts for insights

### For Debugging
1. Check server startup logs first
2. Follow the request flow in api.log
3. Look for ERROR entries in error.log
4. Check database.log for data operations
5. Search for specific engineers or operations

---

## Log Endpoints Security

**Note:** Log endpoints are currently unprotected. For production:

1. Add authentication middleware
2. Restrict access to admin users only
3. Consider IP whitelisting
4. Use HTTPS only

**Example protection:**
```typescript
// Add to server/routes/logs.ts
const requireAuth = (req, res, next) => {
  // Check authentication
  if (!req.headers.authorization) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

router.use(requireAuth);
```

---

## Contact & Support

For logging issues:
1. Check log files in `logs/` directory
2. Verify server is running
3. Check file permissions
4. Review this documentation
5. Contact system administrator
