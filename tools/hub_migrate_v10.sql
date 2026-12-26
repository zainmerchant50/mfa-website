-- v10 (Zain 2026-12-26: "can it say last synced ... and a way for me to force sync"). One row per full sync.
CREATE TABLE IF NOT EXISTS syncs (id INTEGER PRIMARY KEY AUTOINCREMENT, asked_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')), asked_by TEXT NOT NULL DEFAULT 'schedule', status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('queued','running','done','failed')), done_at TEXT, summary TEXT, session_url TEXT);
-- "where is the action item?": one plain line per deadline, shown as "You: ..." or "Claude: ..." with the Do it button.
ALTER TABLE deadlines ADD COLUMN action TEXT;
