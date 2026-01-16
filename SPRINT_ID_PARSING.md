# Sprint ID Parsing Logic

## Enhanced Parsing Strategy

The sprint ID parser now follows this priority order to extract the correct 3-digit sprint number:

### Priority Order

1. **"Sprint" keyword at start with 3 digits** (HIGHEST PRIORITY)
   - Pattern: `^Sprint[-\s](\d{3})`
   - Examples:
     - "Sprint 013 (...)" → **013**
     - "Sprint-013 (...)" → **013**
     - "Sprint 001 (...)" → **001**

2. **"Sprint" keyword at start with any digits** (pad to 3)
   - Pattern: `^Sprint[-\s](\d+)`
   - Examples:
     - "Sprint 13 (...)" → **013**
     - "Sprint 5 (...)" → **005**
     - "Sprint 1 (...)" → **001**

3. **First 3-digit number anywhere**
   - Pattern: `\d{3}`
   - Examples:
     - "AE-AC-team-Dev Sprint-8 (#361)" → **361**
     - "Something 340 other" → **340**

4. **Number with # symbol** (pad to 3)
   - Pattern: `#(\d+)`
   - Examples:
     - "#13" → **013**
     - "#5" → **005**

5. **Any 2-digit number** (pad to 3)
   - Pattern: `\d{2}`
   - Examples:
     - "42" → **042**
     - "99" → **099**

6. **Any number** (pad or truncate to 3)
   - Pattern: `\d+`
   - Examples:
     - "5" → **005**
     - "12345" → **123**

7. **No number found** → **000**

## Test Cases

### Your Data Format
```
Input:  "Sprint 013 (Dev-Flow Engines - Sprint 340 - Yokohama #13)"
Output: "013" ✅

Input:  "Sprint 012 (Dev-Flow Engines - Sprint 352 - Zurich #12)"
Output: "012" ✅

Input:  "Sprint 011 (Dev-Flow Engines - Sprint 351 - Zurich #11)"
Output: "011" ✅

Input:  "Sprint 010 (Dev-Flow Engines - Sprint 350 - Zurich #10)"
Output: "010" ✅
```

### Edge Cases
```
Input:  "Sprint 5"
Output: "005" ✅

Input:  "Sprint-341"
Output: "341" ✅

Input:  "AE-AC-team-Dev Sprint-8 (#361)"
Output: "361" ✅ (first 3-digit number)

Input:  "No numbers here"
Output: "000" ✅
```

## Why This Works

The key insight is that your sprint names follow the pattern:
```
Sprint [3-digit-id] (Description with other numbers)
```

By using `^Sprint[-\s](\d{3})` with the `^` anchor, we ensure we only match the number **immediately after** the "Sprint" keyword at the **start** of the string, ignoring all other numbers that appear later in the description.

## Implementation

The parser is in: `src/utils/fileParser.ts`

Function: `normalizeSprintId(sprintName: string): string`

## Testing

After re-importing your data, you should see:
- Sprint 013, Sprint 012, Sprint 011, etc. (not Sprint 340, Sprint 352, etc.)
- All sprint IDs will be exactly 3 digits
- Hall of Fame will group by correct sprint numbers
