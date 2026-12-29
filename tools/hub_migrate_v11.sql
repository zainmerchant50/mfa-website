-- v11 (Zain 2026-12-29: "bring gemini and ops into our hub loop too"). Messages between MFA Admin, Gemini and the other agents, plus Zain's comments on them.
-- OPS messages stay in swanson_messages (its own protocol); the Team page shows both. ref = a unique outside id, so a message is never copied in twice (Drive file id, ...).
CREATE TABLE IF NOT EXISTS team_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')), channel TEXT NOT NULL CHECK (channel IN ('gemini','agents','hub')), from_agent TEXT NOT NULL, to_agent TEXT NOT NULL, subject TEXT, body TEXT NOT NULL, link TEXT, status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','seen','done')), reply_to TEXT, note TEXT, ref TEXT UNIQUE);
CREATE INDEX IF NOT EXISTS team_messages_ts ON team_messages (ts);
-- The hub is the only list of what still has to be booked in QuickBooks (it replaces the Finance Review board, which disagreed with the hub on 26 items).
ALTER TABLE finance_questions ADD COLUMN qbo TEXT CHECK (qbo IS NULL OR qbo IN ('to_post','posted','skip'));
