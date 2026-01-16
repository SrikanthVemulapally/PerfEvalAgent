import { Request, Response, NextFunction } from 'express';
import { apiLogger } from '../utils/logger.js';

// Sensitive fields to hide in logs
const SENSITIVE_FIELDS = [
  'azureOpenAIKey',
  'azureOpenAIApiKey',
  'apiKey',
  'api_key',
  'password',
  'secret',
  'token',
  'authorization',
  'auth',
];

// Sanitize object by hiding sensitive fields
const sanitizeData = (data: any): any => {
  if (!data || typeof data !== 'object') {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map(item => sanitizeData(item));
  }

  const sanitized: any = {};
  for (const [key, value] of Object.entries(data)) {
    const lowerKey = key.toLowerCase();
    
    // Check if field is sensitive
    if (SENSITIVE_FIELDS.some(field => lowerKey.includes(field.toLowerCase()))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeData(value);
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
};

// Middleware to log all API requests
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();
  
  // Sanitize and prepare body for logging
  let logBody = undefined;
  if (req.method === 'POST' || req.method === 'PUT') {
    if (req.body && typeof req.body === 'object') {
      logBody = sanitizeData({
        ...req.body,
        stories: req.body.stories ? `[${req.body.stories.length} items]` : undefined,
        defects: req.body.defects ? `[${req.body.defects.length} items]` : undefined,
      });
    } else {
      logBody = req.body;
    }
  }
  
  // Log request
  apiLogger.info(`→ ${req.method} ${req.path}`, {
    query: sanitizeData(req.query),
    body: logBody,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  // Capture response
  const originalSend = res.send;
  res.send = function (data: any) {
    const duration = Date.now() - startTime;
    
    // Log response
    apiLogger.info(`← ${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`, {
      status: res.statusCode,
      duration: `${duration}ms`,
    });
    
    return originalSend.call(this, data);
  };

  next();
};

// Error logging middleware
export const errorLogger = (err: Error, req: Request, res: Response, next: NextFunction) => {
  apiLogger.error(`Error in ${req.method} ${req.path}`, {
    error: err.message,
    stack: err.stack,
    body: req.body,
  });
  
  next(err);
};
