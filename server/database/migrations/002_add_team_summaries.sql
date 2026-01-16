-- Add Team AI Summaries table to store team performance reviews and work items summaries

CREATE TABLE IF NOT EXISTS team_ai_summaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_name TEXT NOT NULL,
  summary_type TEXT NOT NULL CHECK(summary_type IN ('performance_review', 'work_items')),
  summary_content TEXT NOT NULL,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(team_name, summary_type)
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_team_ai_summaries_team ON team_ai_summaries(team_name);
CREATE INDEX IF NOT EXISTS idx_team_ai_summaries_type ON team_ai_summaries(summary_type);
