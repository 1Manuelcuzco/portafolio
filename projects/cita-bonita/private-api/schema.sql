CREATE TABLE IF NOT EXISTS events (
  event_id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  sequence INTEGER NOT NULL,
  occurred_at TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  mode TEXT NOT NULL CHECK (mode IN ('live','test')),
  event_type TEXT NOT NULL,
  payload TEXT NOT NULL CHECK (json_valid(payload))
);
CREATE INDEX IF NOT EXISTS events_session ON events(session_id, sequence);
CREATE INDEX IF NOT EXISTS events_mode ON events(mode, event_type);
CREATE TABLE IF NOT EXISTS confirmed_plans (
  plan_id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('live','test')),
  confirmed_at TEXT NOT NULL,
  payload TEXT NOT NULL CHECK (json_valid(payload))
);
CREATE INDEX IF NOT EXISTS confirmed_plans_session ON confirmed_plans(mode,session_id);
