# Deployment Debugging Guide

## Issue: Data Not Getting Imported on Server

### Root Cause
The API URL was hardcoded to `http://localhost:3001/api` which doesn't work when deployed to a server.

### Fix Applied
Changed API URL from absolute to relative: `/api`
- **Development**: Vite proxy forwards `/api` to `http://localhost:3001/api`
- **Production**: `/api` is served by the same server

---

## How to Debug Data Import Issues

### 1. Check Browser Console (F12)
Open browser DevTools and look for:
```
Importing X stories and Y defects to database...
Import successful: { success: true, imported: { stories: X, defects: Y } }
```

### 2. Check Network Tab
- Open DevTools → Network tab
- Upload files
- Look for `POST /api/data/import` request
- Check:
  - **Status**: Should be `200 OK`
  - **Response**: Should show `{ success: true, imported: {...} }`
  - **Request Payload**: Should contain stories and defects arrays

### 3. Check Server Logs
Look for:
```
Imported X stories and Y defects successfully
```

### 4. Common Errors

#### Error: "Failed to fetch"
**Cause**: Server is not running or API endpoint is unreachable
**Fix**: 
- Ensure server is running: `npm run dev:server`
- Check server URL is correct
- Check CORS settings

#### Error: "404 Not Found"
**Cause**: API route not registered
**Fix**: 
- Check `server/index.ts` includes `app.use('/api/data', dataRouter)`
- Restart server

#### Error: "500 Internal Server Error"
**Cause**: Database or server-side error
**Fix**: 
- Check server console for error details
- Check database file exists: `data/performance.db`
- Check database permissions

---

## Verification Steps

### Step 1: Upload Files
1. Click "Import Data"
2. Upload Stories CSV/XLSX
3. Upload Defects CSV/XLSX
4. Click "Import"

### Step 2: Check Browser Console
Press F12 and look for:
```
✅ Importing X stories and Y defects to database...
✅ Import successful: { success: true, ... }
```

### Step 3: Refresh Page
1. Refresh browser (F5)
2. Data should still be there
3. If data disappears, it wasn't saved to database

### Step 4: Check Database
```bash
# On server, check database file
ls -lh data/performance.db

# Query database
sqlite3 data/performance.db "SELECT COUNT(*) FROM stories;"
sqlite3 data/performance.db "SELECT COUNT(*) FROM defects;"
```

---

## Production Deployment Checklist

### 1. Build Frontend
```bash
npm run build
```

### 2. Check Build Output
```bash
ls -lh dist/client
# Should contain: index.html, assets/
```

### 3. Start Production Server
```bash
NODE_ENV=production npm start
```

### 4. Test API Endpoints
```bash
# Health check
curl http://your-server:3001/api/health

# Get data
curl http://your-server:3001/api/data/all
```

### 5. Test Data Import
1. Open browser to `http://your-server:3001`
2. Login
3. Import data files
4. Check browser console for success message
5. Refresh page - data should persist

---

## Environment Variables

### Development (.env.development)
```
VITE_API_URL=/api
```

### Production (.env.production)
```
VITE_API_URL=/api
NODE_ENV=production
PORT=3001
```

---

## API Endpoints

### Import Data
```
POST /api/data/import
Body: { stories: Story[], defects: Defect[] }
Response: { success: true, imported: { stories: X, defects: Y } }
```

### Get All Data
```
GET /api/data/all
Response: { stories: Story[], defects: Defect[], counts: { stories: X, defects: Y } }
```

### Get Stories
```
GET /api/data/stories
Response: { stories: Story[], count: X }
```

### Get Defects
```
GET /api/data/defects
Response: { defects: Defect[], count: X }
```

---

## Database Schema

### Location
```
data/performance.db
```

### Tables
- `stories` - User stories
- `defects` - Defects/bugs
- `engineers` - Engineer master data
- `teams` - Team master data
- `sprints` - Sprint master data
- `ai_summaries` - AI-generated summaries

### Check Database
```bash
# Count records
sqlite3 data/performance.db "SELECT COUNT(*) FROM stories;"
sqlite3 data/performance.db "SELECT COUNT(*) FROM defects;"
sqlite3 data/performance.db "SELECT COUNT(*) FROM ai_summaries;"

# View recent imports
sqlite3 data/performance.db "SELECT * FROM import_history ORDER BY imported_at DESC LIMIT 5;"
```

---

## Troubleshooting

### Data Not Persisting After Refresh
**Symptom**: Data shows after upload but disappears on refresh
**Cause**: Data not saved to database
**Solution**: 
1. Check browser console for import errors
2. Check network tab for failed API calls
3. Check server logs for database errors

### "Failed to import data" Error
**Symptom**: Alert shows "Failed to import data to database"
**Cause**: API call failed or server error
**Solution**:
1. Open browser console (F12)
2. Look for detailed error message
3. Check network tab for failed request
4. Check server logs

### Empty Dashboard After Deployment
**Symptom**: Dashboard shows "No data available"
**Cause**: Database file not copied or data not imported
**Solution**:
1. Check if `data/performance.db` exists on server
2. Re-import data files
3. Check file permissions

---

## Success Indicators

### ✅ Import Successful
- Browser console shows: "Import successful"
- Alert shows: "Successfully imported X stories and Y defects"
- Network tab shows: 200 OK response
- Data persists after page refresh

### ✅ Server Running Correctly
- Server console shows: "Database initialized successfully"
- Health check returns: `{ status: 'ok', database: 'connected' }`
- API endpoints respond with data

### ✅ Database Working
- `data/performance.db` file exists
- File size > 0 bytes
- Can query tables successfully
- Data persists across server restarts

---

## Contact & Support

If issues persist:
1. Check all console logs (browser + server)
2. Verify network requests in DevTools
3. Test API endpoints directly with curl
4. Check database file and permissions
5. Review server logs for errors
