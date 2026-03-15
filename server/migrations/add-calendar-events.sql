CREATE TABLE IF NOT EXISTS calendar_events (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'everyone',
  recurrence_type TEXT NOT NULL DEFAULT 'none',
  recurrence_end_date TEXT,
  parent_event_id VARCHAR REFERENCES calendar_events(id) ON DELETE CASCADE,
  excluded_dates TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_by VARCHAR REFERENCES staff_members(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS calendar_events_start_date_idx ON calendar_events(start_date);
CREATE INDEX IF NOT EXISTS calendar_events_visibility_idx ON calendar_events(visibility);
CREATE INDEX IF NOT EXISTS calendar_events_parent_event_id_idx ON calendar_events(parent_event_id);
