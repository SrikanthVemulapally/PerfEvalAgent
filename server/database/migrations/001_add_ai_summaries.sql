-- Add AI Summaries table to store performance reviews and work items summaries

CREATE TABLE IF NOT EXISTS ai_summaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  engineer_name TEXT NOT NULL,
  summary_type TEXT NOT NULL CHECK(summary_type IN ('performance_review', 'work_items')),
  summary_content TEXT NOT NULL,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(engineer_name, summary_type)
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_ai_summaries_engineer ON ai_summaries(engineer_name);
CREATE INDEX IF NOT EXISTS idx_ai_summaries_type ON ai_summaries(summary_type);
