-- MFA Hub v8 (2026-12-26): help and ready-to-copy drafts for the Swanson clients page (Zain only).
-- One row per open item: clients = client keys (functions/_shared/swanson.js), keys = words separated by | that identify the item in the daily report.
-- choices = JSON list of one-tap answers. options = JSON [{"l":"label","t":"text"}] that fill {{PICK}} in the body. status: live | sent | retired.
CREATE TABLE IF NOT EXISTS swanson_help (id INTEGER PRIMARY KEY AUTOINCREMENT, clients TEXT NOT NULL, keys TEXT NOT NULL, explain TEXT, choices TEXT, via TEXT, to_name TEXT, subject TEXT,
  body TEXT, options TEXT, check_first TEXT, source TEXT, status TEXT NOT NULL DEFAULT 'live' CHECK (status IN ('live','sent','retired')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')), sent_at TEXT);
