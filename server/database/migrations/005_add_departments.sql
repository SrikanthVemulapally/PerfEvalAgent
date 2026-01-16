-- Create departments table
CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  color TEXT DEFAULT '#3B82F6',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create team_departments mapping table
CREATE TABLE IF NOT EXISTS team_departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_name TEXT NOT NULL,
  department_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
  UNIQUE(team_name)
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_team_departments_team ON team_departments(team_name);
CREATE INDEX IF NOT EXISTS idx_team_departments_dept ON team_departments(department_id);
