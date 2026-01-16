import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { Story, Defect } from '../types';

/**
 * Extract and normalize sprint ID from sprint name.
 * Handles various formats like:
 * - "Sprint 013 (Dev-Flow Engines - Sprint 340 - Yokohama #13)" → "013"
 * - "Sprint 341", "Sprint-341" → "341"
 * - "Sprint 42" → "042" (pads to 3 digits)
 * Returns the number as a string (e.g., "341", "350", "042").
 * If no number is found, returns "000".
 */
const normalizeSprintId = (sprintName: string): string => {
  if (!sprintName) return '000';
  
  // Priority 1: Look for "Sprint" followed by space/dash and exactly 3 digits
  // This handles: "Sprint 013", "Sprint-013"
  let match = sprintName.match(/^Sprint[-\s](\d{3})/i);
  if (match) {
    return match[1];
  }
  
  // Priority 2: Look for "Sprint" followed by space/dash and any digits (pad to 3)
  // This handles: "Sprint 13", "Sprint-5"
  match = sprintName.match(/^Sprint[-\s](\d+)/i);
  if (match) {
    const num = match[1];
    if (num.length <= 3) {
      return num.padStart(3, '0');
    }
    return num.substring(0, 3);
  }
  
  // Priority 3: Look for the FIRST 3-digit number in the string
  // This handles any format with 3-digit numbers
  match = sprintName.match(/\d{3}/);
  if (match) {
    return match[0];
  }
  
  // Priority 4: Look for numbers in parentheses with # (e.g., "#13")
  match = sprintName.match(/#(\d+)/);
  if (match) {
    const num = match[1];
    if (num.length <= 3) {
      return num.padStart(3, '0');
    }
    return num.substring(0, 3);
  }
  
  // Priority 5: Look for any 2-digit number and pad
  match = sprintName.match(/\d{2}/);
  if (match) {
    return match[0].padStart(3, '0');
  }
  
  // Priority 6: Find any number and normalize
  match = sprintName.match(/\d+/);
  if (match) {
    const num = match[0];
    if (num.length <= 3) {
      return num.padStart(3, '0');
    }
    return num.substring(0, 3);
  }
  
  return '000';
};

export const parseStoriesFile = async (file: File): Promise<Story[]> => {
  const data = await parseFile(file);
  
  const stories = data.map((row: any) => {
    const sprintName = String(row['Sprint'] || '');
    const sprintId = normalizeSprintId(sprintName);
    
    return {
      id: String(row['Number'] || ''),
      type: String(row['Type'] || ''),
      title: String(row['Short description'] || ''),
      targetVersion: String(row['Target version'] || ''),
      epic: String(row['Epic'] || ''),
      sprint: sprintName,
      sprintId: sprintId,
      assignmentGroup: String(row['Assignment group'] || ''),
      storyPoints: parseFloat(row['Story Points']) || 0,
      assignee: String(row['Assigned to'] || ''),
      state: String(row['State'] || ''),
    };
  }).filter(story => {
    // Only import stories with valid ID and Complete/Closed/Resolved state
    if (!story.id) return false;
    const state = story.state.toLowerCase();
    return state === 'complete' || state === 'closed' || state === 'resolved';
  });
  
  console.log(`Imported ${stories.length} complete stories (filtered out non-complete stories)`);
  return stories;
};

export const parseDefectsFile = async (file: File): Promise<Defect[]> => {
  const data = await parseFile(file);
  
  const defects = data.map((row: any) => ({
    id: String(row['Number'] || ''),
    problemNumber: String(row['Problem Number'] || ''),
    classification: String(row['Defect classification'] || ''),
    severity: String(row['Severity'] || ''),
    state: String(row['State'] || ''),
    assignee: String(row['Assigned to'] || ''),
    assignmentGroup: String(row['Assignment group'] || ''),
    priority: String(row['Priority'] || ''),
    targetVersion: String(row['Target version'] || ''),
    title: String(row['Short description'] || ''),
    storyPoints: parseFloat(row['Story Points']) || 1,
  })).filter(defect => {
    // Only import defects with valid ID and Fixed/Complete/Closed/Resolved state
    if (!defect.id) return false;
    const state = defect.state.toLowerCase();
    return state === 'fixed' || state === 'complete' || state === 'closed' || state === 'resolved';
  });
  
  console.log(`Imported ${defects.length} fixed defects (filtered out non-fixed defects)`);
  return defects;
};

const parseFile = async (file: File): Promise<any[]> => {
  const fileName = file.name.toLowerCase();
  
  if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
    return parseExcelFile(file);
  } else if (fileName.endsWith('.csv')) {
    return parseCSVFile(file);
  } else {
    throw new Error('Unsupported file format. Please upload CSV or XLSX files.');
  }
};

const parseExcelFile = async (file: File): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet);
        resolve(jsonData);
      } catch (error) {
        reject(new Error('Failed to parse Excel file'));
      }
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
};

const parseCSVFile = async (file: File): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        resolve(results.data);
      },
      error: (error) => {
        reject(new Error(`Failed to parse CSV: ${error.message}`));
      },
    });
  });
};
