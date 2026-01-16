import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Log directory
const logDir = path.join(__dirname, '../../logs');

// Ensure log directory exists
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// Log file paths
const logFiles = {
  all: path.join(logDir, 'app.log'),
  error: path.join(logDir, 'error.log'),
  api: path.join(logDir, 'api.log'),
  database: path.join(logDir, 'database.log'),
};

// Log levels
export enum LogLevel {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  DEBUG = 'DEBUG',
}

// Format timestamp
const getTimestamp = (): string => {
  return new Date().toISOString();
};

// Write to log file
const writeToFile = (filePath: string, message: string) => {
  try {
    fs.appendFileSync(filePath, message + '\n');
  } catch (error) {
    console.error('Failed to write to log file:', error);
  }
};

// Format log message
const formatMessage = (level: LogLevel, category: string, message: string, data?: any): string => {
  const timestamp = getTimestamp();
  let logMessage = `[${timestamp}] [${level}] [${category}] ${message}`;
  
  if (data) {
    logMessage += `\nData: ${JSON.stringify(data, null, 2)}`;
  }
  
  return logMessage;
};

// Logger class
export class Logger {
  private category: string;

  constructor(category: string) {
    this.category = category;
  }

  info(message: string, data?: any) {
    const logMessage = formatMessage(LogLevel.INFO, this.category, message, data);
    console.log(logMessage);
    writeToFile(logFiles.all, logMessage);
    
    if (this.category === 'API') {
      writeToFile(logFiles.api, logMessage);
    } else if (this.category === 'DATABASE') {
      writeToFile(logFiles.database, logMessage);
    }
  }

  warn(message: string, data?: any) {
    const logMessage = formatMessage(LogLevel.WARN, this.category, message, data);
    console.warn(logMessage);
    writeToFile(logFiles.all, logMessage);
  }

  error(message: string, error?: any) {
    const errorData = error instanceof Error ? {
      message: error.message,
      stack: error.stack,
      name: error.name,
    } : error;
    
    const logMessage = formatMessage(LogLevel.ERROR, this.category, message, errorData);
    console.error(logMessage);
    writeToFile(logFiles.all, logMessage);
    writeToFile(logFiles.error, logMessage);
  }

  debug(message: string, data?: any) {
    if (process.env.NODE_ENV === 'development') {
      const logMessage = formatMessage(LogLevel.DEBUG, this.category, message, data);
      console.debug(logMessage);
      writeToFile(logFiles.all, logMessage);
    }
  }

  // Log API request
  apiRequest(method: string, path: string, body?: any) {
    const message = `${method} ${path}`;
    this.info(message, body ? { body } : undefined);
  }

  // Log API response
  apiResponse(method: string, path: string, status: number, data?: any) {
    const message = `${method} ${path} - ${status}`;
    this.info(message, data);
  }

  // Log database operation
  dbOperation(operation: string, table: string, count?: number) {
    const message = `${operation} on ${table}${count !== undefined ? ` (${count} records)` : ''}`;
    this.info(message);
  }
}

// Create logger instances
export const createLogger = (category: string): Logger => {
  return new Logger(category);
};

// Default loggers
export const apiLogger = new Logger('API');
export const dbLogger = new Logger('DATABASE');
export const appLogger = new Logger('APP');

// Log rotation (keep last 7 days)
export const rotateLogsIfNeeded = () => {
  const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds
  const now = Date.now();

  Object.values(logFiles).forEach(filePath => {
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      const age = now - stats.mtimeMs;

      if (age > maxAge) {
        // Archive old log
        const archivePath = `${filePath}.${new Date(stats.mtime).toISOString().split('T')[0]}`;
        fs.renameSync(filePath, archivePath);
        appLogger.info(`Rotated log file: ${path.basename(filePath)}`);
      }
    }
  });
};

// Clean up old archived logs (keep last 30 days)
export const cleanupOldLogs = () => {
  const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
  const now = Date.now();

  if (fs.existsSync(logDir)) {
    const files = fs.readdirSync(logDir);
    
    files.forEach(file => {
      const filePath = path.join(logDir, file);
      const stats = fs.statSync(filePath);
      const age = now - stats.mtimeMs;

      if (age > maxAge && file.includes('.log.')) {
        fs.unlinkSync(filePath);
        appLogger.info(`Deleted old log file: ${file}`);
      }
    });
  }
};
