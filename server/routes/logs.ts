import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { apiLogger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Log directory
const logDir = path.join(__dirname, '../../logs');

// Get list of log files
router.get('/logs', (req, res) => {
  try {
    if (!fs.existsSync(logDir)) {
      return res.json({ files: [] });
    }

    const files = fs.readdirSync(logDir)
      .filter(file => file.endsWith('.log'))
      .map(file => {
        const filePath = path.join(logDir, file);
        const stats = fs.statSync(filePath);
        return {
          name: file,
          size: stats.size,
          modified: stats.mtime,
          path: `/api/logs/${file}`,
        };
      })
      .sort((a, b) => b.modified.getTime() - a.modified.getTime());

    res.json({ files });
  } catch (error) {
    apiLogger.error('Error listing log files', error);
    res.status(500).json({ 
      error: 'Failed to list log files',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Get specific log file content
router.get('/logs/:filename', (req, res) => {
  try {
    const { filename } = req.params;
    const { lines = '100', tail = 'true' } = req.query;

    // Validate filename (prevent directory traversal)
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }

    const filePath = path.join(logDir, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Log file not found' });
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    const allLines = content.split('\n');

    let resultLines: string[];
    if (tail === 'true') {
      // Get last N lines
      const lineCount = parseInt(lines as string, 10) || 100;
      resultLines = allLines.slice(-lineCount);
    } else {
      // Get first N lines
      const lineCount = parseInt(lines as string, 10) || 100;
      resultLines = allLines.slice(0, lineCount);
    }

    res.json({
      filename,
      totalLines: allLines.length,
      returnedLines: resultLines.length,
      content: resultLines.join('\n'),
    });
  } catch (error) {
    apiLogger.error('Error reading log file', error);
    res.status(500).json({ 
      error: 'Failed to read log file',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Download log file
router.get('/logs/:filename/download', (req, res) => {
  try {
    const { filename } = req.params;

    // Validate filename (prevent directory traversal)
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }

    const filePath = path.join(logDir, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Log file not found' });
    }

    res.download(filePath, filename);
  } catch (error) {
    apiLogger.error('Error downloading log file', error);
    res.status(500).json({ 
      error: 'Failed to download log file',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Clear specific log file
router.delete('/logs/:filename', (req, res) => {
  try {
    const { filename } = req.params;

    // Validate filename (prevent directory traversal)
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }

    const filePath = path.join(logDir, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Log file not found' });
    }

    // Clear file content but keep the file
    fs.writeFileSync(filePath, '');
    apiLogger.info(`Log file cleared: ${filename}`);

    res.json({ 
      success: true,
      message: `Log file ${filename} cleared successfully`,
    });
  } catch (error) {
    apiLogger.error('Error clearing log file', error);
    res.status(500).json({ 
      error: 'Failed to clear log file',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export { router as logsRouter };
