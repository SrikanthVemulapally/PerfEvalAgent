# Debugging Sprint 000 (Unparsed Sprint Names)

## What is Sprint 000?

Sprint 000 is a special category that contains stories where the sprint ID could not be parsed from the sprint name. This typically happens when:

1. The sprint name doesn't follow the expected format
2. The sprint field is empty
3. The sprint name has an unusual format that the parser doesn't recognize

## How to Check What's in Sprint 000

### Method 1: Browser Console (Easiest)

1. Open your browser's Developer Tools (F12)
2. Go to the **Console** tab
3. Select "Sprint 000" in the Hall of Fame dropdown
4. Look for these console messages:

```
⚠️ Sprint 000 contains X stories with unparsed sprint names:
Unique sprint names in Sprint 000: [...]
Sample stories: [...]
```

This will show you:
- How many stories are in Sprint 000
- The unique sprint names that couldn't be parsed
- Sample story IDs and their sprint names

### Method 2: Check the Data

1. Select "Sprint 000 (Unparsed)" from the dropdown
2. Look at the Hall of Fame awards - they will show engineers who worked on these unparsed stories
3. Check the console for detailed information

## Common Causes & Solutions

### Cause 1: Empty Sprint Field
**Example**: Sprint field is blank or null
**Solution**: Ensure all stories have a sprint value in your import file

### Cause 2: Non-Standard Format
**Example**: "Backlog", "Future", "TBD"
**Solution**: These are valid - they represent stories not assigned to a numbered sprint

### Cause 3: Unusual Naming
**Example**: "Q4-2024", "Release-1.0"
**Solution**: Update the parser in `src/utils/fileParser.ts` to handle this format

## Expected Sprint Formats

The parser currently handles:

✅ **"Sprint 013"** → 013
✅ **"Sprint-013"** → 013
✅ **"Sprint 13"** → 013 (padded)
✅ **"Sprint 5"** → 005 (padded)
✅ **"Sprint 013 (Dev-Flow Engines - Sprint 340 - Yokohama #13)"** → 013

❌ **"Backlog"** → 000
❌ **""** (empty) → 000
❌ **"Q4-Sprint"** → 000

## How to Fix Sprint 000 Issues

### Option 1: Fix the Data
Update your source data to use standard sprint naming:
- "Sprint 001", "Sprint 002", etc.

### Option 2: Update the Parser
If you have a specific format, update `normalizeSprintId()` in:
`src/utils/fileParser.ts`

### Option 3: Accept It
Sprint 000 is valid for:
- Backlog items
- Future work
- Stories not yet assigned to a sprint

## Viewing Sprint 000 Data

1. **Hall of Fame**: Select "Sprint 000 (Unparsed)" from dropdown
2. **Console Logs**: Check browser console for detailed breakdown
3. **Filters**: Use sprint filter to see all Sprint 000 stories across the app

## Example Console Output

```javascript
⚠️ Sprint 000 contains 45 stories with unparsed sprint names:

Unique sprint names in Sprint 000: 
[
  "Backlog",
  "Future Work",
  "",
  "TBD"
]

Sample stories: 
[
  { id: "STORY-001", sprint: "Backlog", sprintId: "000" },
  { id: "STORY-002", sprint: "", sprintId: "000" },
  { id: "STORY-003", sprint: "Future Work", sprintId: "000" }
]
```

## Quick Actions

### To Exclude Sprint 000 from Analysis
Use the sprint filter to deselect "Sprint 000"

### To See Only Sprint 000
Select "Sprint 000 (Unparsed)" in Hall of Fame dropdown

### To Fix Specific Stories
1. Check console logs to identify the sprint names
2. Update your source data
3. Re-import

---

**Note**: Sprint 000 is not an error - it's a catch-all for stories that don't fit the standard sprint naming pattern. This is useful for tracking backlog items and future work.
