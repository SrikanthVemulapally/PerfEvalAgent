import express from 'express';
import cors from 'cors';
import { initializeDatabase, closeDatabase } from './database/db.js';
import { releaseSummaryRouter } from './routes/releaseSummary.js';
import { engineerSummaryRouter } from './routes/engineerSummary.js';
import { workItemsSummaryRouter } from './routes/workItemsSummary.js';
import { teamSummaryRouter } from './routes/teamSummary.js';
import { aiSummariesRouter } from './routes/aiSummaries.js';
import { dataRouter } from './routes/dataNew.js';
import yearReflectionRouter from './routes/yearReflection.js';
import { logsRouter } from './routes/logs.js';
import userPreferencesRouter from './routes/userPreferences.js';
import releaseSummaryStorageRouter from './routes/releaseSummaryStorage.js';
import { departmentsRouter } from './routes/departments.js';
import { requestLogger, errorLogger } from './middleware/requestLogger.js';
import { appLogger, rotateLogsIfNeeded, cleanupOldLogs } from './utils/logger.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Log startup
appLogger.info('='.repeat(80));
appLogger.info('Starting Performance Evaluation Agent Server');
appLogger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
appLogger.info(`Port: ${PORT}`);
appLogger.info('='.repeat(80));

// Initialize database (directory creation handled in db.ts)
try {
  appLogger.info('Initializing database...');
  initializeDatabase();
  appLogger.info('✓ Database initialized successfully');
} catch (error) {
  appLogger.error('Failed to initialize database', error);
  process.exit(1);
}

// Rotate and cleanup logs on startup
try {
  rotateLogsIfNeeded();
  cleanupOldLogs();
} catch (error) {
  appLogger.warn('Failed to rotate/cleanup logs', error);
}

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Add cache-control headers to prevent browser caching
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Log request origin for debugging
app.use((req, res, next) => {
  const origin = req.headers.origin || req.headers.referer || 'unknown';
  const host = req.headers.host || 'unknown';
  appLogger.debug(`Request: ${req.method} ${req.url} | Origin: ${origin} | Host: ${host}`);
  next();
});

// Request logging middleware
app.use(requestLogger);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: 'connected' });
});

// API routes
app.use('/api/data', dataRouter);
app.use('/api', releaseSummaryRouter);
app.use('/api', engineerSummaryRouter);
app.use('/api', workItemsSummaryRouter);
app.use('/api', teamSummaryRouter);
app.use('/api', aiSummariesRouter);
app.use('/api/year-reflection', yearReflectionRouter);
app.use('/api', userPreferencesRouter);
app.use('/api', releaseSummaryStorageRouter);
app.use('/api', departmentsRouter);
app.use('/api', logsRouter);

// Error logging middleware (must be after routes)
app.use(errorLogger);

// Serve static frontend in production
if (process.env.NODE_ENV === 'production') {
  appLogger.info('Serving static frontend from dist/client');
  app.use(express.static('dist/client'));
}

// Graceful shutdown
process.on('SIGINT', () => {
  appLogger.info('Received SIGINT signal');
  appLogger.info('Shutting down gracefully...');
  closeDatabase();
  appLogger.info('Server stopped');
  process.exit(0);
});

process.on('SIGTERM', () => {
  appLogger.info('Received SIGTERM signal');
  appLogger.info('Shutting down gracefully...');
  closeDatabase();
  appLogger.info('Server stopped');
  process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  appLogger.error('Uncaught Exception', error);
  closeDatabase();
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  appLogger.error('Unhandled Rejection', { reason, promise });
});

app.listen(PORT, () => {
  appLogger.info('='.repeat(80));
  appLogger.info(`✓ Server running on http://localhost:${PORT}`);
  appLogger.info(`✓ Database: SQLite (local)`);
  appLogger.info(`✓ Logs directory: logs/`);
  appLogger.info('='.repeat(80));
  console.log(`\n✓ Server running on http://localhost:${PORT}`);
  console.log(`✓ Logs: logs/app.log`);
});
