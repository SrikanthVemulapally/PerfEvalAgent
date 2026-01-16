-- Migration: Add release_summaries table for storing generated summaries
-- This replaces localStorage with backend database storage

CREATE TABLE IF NOT EXISTS release_summaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL DEFAULT 'default_user',
  summary_key TEXT NOT NULL,
  summary_type TEXT NOT NULL, -- 'combined', 'highlevel', 'reflection'
  summary_data TEXT NOT NULL, -- JSON string
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, summary_key, summary_type)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_release_summaries_user_key 
ON release_summaries(user_id, summary_key, summary_type);

-- Create index for cleanup queries
CREATE INDEX IF NOT EXISTS idx_release_summaries_updated 
ON release_summaries(updated_at);
