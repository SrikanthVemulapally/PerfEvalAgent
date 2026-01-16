-- Performance Evaluation Database Schema
-- Designed for engineer and team performance tracking

-- ============================================
-- MASTER TABLES
-- ============================================

-- Teams Master
CREATE TABLE IF NOT EXISTS teams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  original_name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Engineers Master
CREATE TABLE IF NOT EXISTS engineers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  email TEXT,
  team_id INTEGER,
  is_active BOOLEAN DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (team_id) REFERENCES teams(id)
);

-- Sprints Master
CREATE TABLE IF NOT EXISTS sprints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sprint_id TEXT NOT NULL UNIQUE, -- Normalized 3-digit ID (e.g., "341", "350")
  sprint_name TEXT NOT NULL, -- Original name (e.g., "AE-AC-team-Dev Sprint-8 (#361)")
  start_date DATE,
  end_date DATE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Target Versions Master
CREATE TABLE IF NOT EXISTS target_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  version_name TEXT NOT NULL UNIQUE,
  release_date DATE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TRANSACTION TABLES
-- ============================================

-- Stories (User Stories)
CREATE TABLE IF NOT EXISTS stories (
  id TEXT PRIMARY KEY, -- Story Number (e.g., "STRY0012345")
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  epic TEXT,
  state TEXT NOT NULL,
  story_points REAL DEFAULT 0,
  sprint_id INTEGER,
  target_version_id INTEGER,
  team_id INTEGER,
  assignee_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sprint_id) REFERENCES sprints(id),
  FOREIGN KEY (target_version_id) REFERENCES target_versions(id),
  FOREIGN KEY (team_id) REFERENCES teams(id),
  FOREIGN KEY (assignee_id) REFERENCES engineers(id)
);

-- Defects
CREATE TABLE IF NOT EXISTS defects (
  id TEXT PRIMARY KEY, -- Defect Number (e.g., "PRB0012345")
  problem_number TEXT,
  classification TEXT,
  severity TEXT,
  priority TEXT,
  state TEXT NOT NULL,
  title TEXT NOT NULL,
  story_points REAL DEFAULT 1,
  target_version_id INTEGER,
  team_id INTEGER,
  assignee_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (target_version_id) REFERENCES target_versions(id),
  FOREIGN KEY (team_id) REFERENCES teams(id),
  FOREIGN KEY (assignee_id) REFERENCES engineers(id)
);

-- ============================================
-- COMPUTED/CACHE TABLES
-- ============================================

-- Engineer Metrics (Pre-calculated for performance)
CREATE TABLE IF NOT EXISTS engineer_metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  engineer_id INTEGER NOT NULL,
  sprint_id INTEGER,
  stories_completed INTEGER DEFAULT 0,
  story_points_completed REAL DEFAULT 0,
  defects_fixed INTEGER DEFAULT 0,
  contribution_score REAL DEFAULT 0,
  calculated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (engineer_id) REFERENCES engineers(id),
  FOREIGN KEY (sprint_id) REFERENCES sprints(id),
  UNIQUE(engineer_id, sprint_id)
);

-- Team Metrics (Pre-calculated for performance)
CREATE TABLE IF NOT EXISTS team_metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id INTEGER NOT NULL,
  sprint_id INTEGER,
  total_stories INTEGER DEFAULT 0,
  total_story_points REAL DEFAULT 0,
  total_defects INTEGER DEFAULT 0,
  engineer_count INTEGER DEFAULT 0,
  avg_contribution_per_engineer REAL DEFAULT 0,
  calculated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (team_id) REFERENCES teams(id),
  FOREIGN KEY (sprint_id) REFERENCES sprints(id),
  UNIQUE(team_id, sprint_id)
);

-- ============================================
-- SETTINGS & CONFIGURATION
-- ============================================

-- Application Settings
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Data Import History
CREATE TABLE IF NOT EXISTS import_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  import_type TEXT NOT NULL, -- 'stories' or 'defects'
  record_count INTEGER NOT NULL,
  file_name TEXT,
  imported_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  imported_by TEXT
);

-- AI Summaries (Performance Reviews and Work Items)
CREATE TABLE IF NOT EXISTS ai_summaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  engineer_name TEXT NOT NULL,
  summary_type TEXT NOT NULL CHECK(summary_type IN ('performance_review', 'work_items')),
  summary_content TEXT NOT NULL,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(engineer_name, summary_type)
);

-- Team AI Summaries (Team Performance Reviews and Work Items)
CREATE TABLE IF NOT EXISTS team_ai_summaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_name TEXT NOT NULL,
  summary_type TEXT NOT NULL CHECK(summary_type IN ('performance_review', 'work_items')),
  summary_content TEXT NOT NULL,
  generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(team_name, summary_type)
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

-- Stories indexes
CREATE INDEX IF NOT EXISTS idx_stories_sprint ON stories(sprint_id);
CREATE INDEX IF NOT EXISTS idx_stories_team ON stories(team_id);
CREATE INDEX IF NOT EXISTS idx_stories_assignee ON stories(assignee_id);
CREATE INDEX IF NOT EXISTS idx_stories_version ON stories(target_version_id);
CREATE INDEX IF NOT EXISTS idx_stories_state ON stories(state);

-- Defects indexes
CREATE INDEX IF NOT EXISTS idx_defects_team ON defects(team_id);
CREATE INDEX IF NOT EXISTS idx_defects_assignee ON defects(assignee_id);
CREATE INDEX IF NOT EXISTS idx_defects_version ON defects(target_version_id);
CREATE INDEX IF NOT EXISTS idx_defects_state ON defects(state);

-- Engineer metrics indexes
CREATE INDEX IF NOT EXISTS idx_engineer_metrics_engineer ON engineer_metrics(engineer_id);
CREATE INDEX IF NOT EXISTS idx_engineer_metrics_sprint ON engineer_metrics(sprint_id);

-- Team metrics indexes
CREATE INDEX IF NOT EXISTS idx_team_metrics_team ON team_metrics(team_id);
CREATE INDEX IF NOT EXISTS idx_team_metrics_sprint ON team_metrics(sprint_id);

-- AI summaries indexes
CREATE INDEX IF NOT EXISTS idx_ai_summaries_engineer ON ai_summaries(engineer_name);
CREATE INDEX IF NOT EXISTS idx_ai_summaries_type ON ai_summaries(summary_type);

-- Team AI summaries indexes
CREATE INDEX IF NOT EXISTS idx_team_ai_summaries_team ON team_ai_summaries(team_name);
CREATE INDEX IF NOT EXISTS idx_team_ai_summaries_type ON team_ai_summaries(summary_type);

-- ============================================
-- VIEWS FOR COMMON QUERIES
-- ============================================

-- Engineer Performance View (with names and team info)
CREATE VIEW IF NOT EXISTS v_engineer_performance AS
SELECT 
  e.id as engineer_id,
  e.name as engineer_name,
  t.display_name as team_name,
  s.sprint_id,
  s.sprint_name,
  em.stories_completed,
  em.story_points_completed,
  em.defects_fixed,
  em.contribution_score,
  em.calculated_at
FROM engineer_metrics em
JOIN engineers e ON em.engineer_id = e.id
LEFT JOIN teams t ON e.team_id = t.id
LEFT JOIN sprints s ON em.sprint_id = s.id;

-- Team Performance View
CREATE VIEW IF NOT EXISTS v_team_performance AS
SELECT 
  t.id as team_id,
  t.display_name as team_name,
  s.sprint_id,
  s.sprint_name,
  tm.total_stories,
  tm.total_story_points,
  tm.total_defects,
  tm.engineer_count,
  tm.avg_contribution_per_engineer,
  tm.calculated_at
FROM team_metrics tm
JOIN teams t ON tm.team_id = t.id
LEFT JOIN sprints s ON tm.sprint_id = s.id;

-- Story Details View (with all related info)
CREATE VIEW IF NOT EXISTS v_story_details AS
SELECT 
  st.id,
  st.type,
  st.title,
  st.epic,
  st.state,
  st.story_points,
  s.sprint_id,
  s.sprint_name,
  tv.version_name as target_version,
  t.display_name as team_name,
  e.name as assignee_name,
  st.created_at
FROM stories st
LEFT JOIN sprints s ON st.sprint_id = s.id
LEFT JOIN target_versions tv ON st.target_version_id = tv.id
LEFT JOIN teams t ON st.team_id = t.id
LEFT JOIN engineers e ON st.assignee_id = e.id;
