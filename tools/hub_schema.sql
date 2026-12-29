-- MFA Hub (D1 database "mfa-hub", binding HUB_DB). Private data lives only in D1, never in the repo.
CREATE TABLE IF NOT EXISTS board_items (
  id TEXT PRIMARY KEY,            -- "<kind>:<ref>", e.g. agent:Hub, idea:20261103-0915-referral, activity:20261104T091900-Hub
  kind TEXT NOT NULL CHECK (kind IN ('agent','idea','activity')),
  ref TEXT NOT NULL,              -- doc id on the Agent Board artifact
  agent TEXT,                     -- agent name (agent rows: the agent itself)
  title TEXT,                     -- agent: role · idea: title · activity: event text
  status TEXT,                    -- agent: Working|Scheduled|Blocked|Idle · idea: new|approved|declined|done
  at TEXT,                        -- ISO time (agent: last_run, idea: at, activity: at)
  data TEXT NOT NULL DEFAULT '{}',-- the full source document as JSON
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS board_kind_at ON board_items(kind, at DESC);

CREATE TABLE IF NOT EXISTS calendar_items (
  id TEXT PRIMARY KEY,            -- Content Calendar doc id
  date TEXT NOT NULL,             -- YYYY-MM-DD (ET)
  time TEXT,                      -- HH:MM ET or NULL
  time_tbc INTEGER NOT NULL DEFAULT 0,
  platform TEXT,
  title TEXT,
  status TEXT,                    -- scheduled|published|...
  agent TEXT,
  link TEXT,
  note TEXT,
  source TEXT,
  updated_at TEXT,
  metrics_at TEXT,   -- v2: when the numbers were read
  impressions INTEGER,
  clicks INTEGER,
  engagements INTEGER,
  leads INTEGER,
  stats_link TEXT    -- v3: the platform's stats page for this post (e.g. MailerLite report)
);
CREATE INDEX IF NOT EXISTS cal_date ON calendar_items(date);

CREATE TABLE IF NOT EXISTS ads_metrics (
  date TEXT NOT NULL,             -- YYYY-MM-DD (last day of the window)
  platform TEXT NOT NULL,         -- Google Ads, Pinterest Ads, Instagram, ...
  campaign TEXT NOT NULL DEFAULT 'All',
  window_days INTEGER NOT NULL DEFAULT 1,  -- 1 = one day; 7 = a 7-day total ending on date
  impressions INTEGER, clicks INTEGER, spend REAL, conversions INTEGER,
  source TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  PRIMARY KEY (date, platform, campaign, window_days)
);

CREATE TABLE IF NOT EXISTS finance_questions (
  id TEXT PRIMARY KEY,            -- Finance Review item id
  created_at TEXT NOT NULL,
  question TEXT NOT NULL,
  suggested_answer TEXT,
  status TEXT NOT NULL DEFAULT 'open',  -- open (waiting on Zain) | new (Zain answered in the Hub) | seen | done | answered/posted (from the Finance Review board)
  zain_answer TEXT,
  answered_at TEXT,
  agent_note TEXT,
  source TEXT,
  data TEXT NOT NULL DEFAULT '{}',
  suggestions TEXT NOT NULL DEFAULT '[]',  -- JSON array of one-click answers (v2)
  kind TEXT CHECK (kind IS NULL OR kind IN ('txn','other')),  -- v4: txn = one bank/card transaction, other = decisions/setup
  confidence TEXT CHECK (confidence IS NULL OR confidence IN ('high','med','low')),  -- v5: Finance's confidence (tools/hub_sync.md)
  auto_posted_at TEXT             -- v5: when Finance auto-posted a High row in QuickBooks; NULL unless it did
);
CREATE INDEX IF NOT EXISTS fin_status ON finance_questions(status);

CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  page TEXT NOT NULL CHECK (page IN ('home','board','calendar','ads','finance','leads','tasks','log')),
  item_ref TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','seen','done')),
  agent_note TEXT,
  kind TEXT NOT NULL DEFAULT 'comment'   -- comment | question (v2)
);
CREATE INDEX IF NOT EXISTS comments_status ON comments(status, created_at);

-- v2 (tools/hub_migrate_v2.sql)
CREATE TABLE IF NOT EXISTS needs (
  id TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  source TEXT NOT NULL, agent TEXT, title TEXT NOT NULL, detail TEXT, ref TEXT,
  suggestions TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','new','seen','done')),
  answer TEXT, answered_at TEXT, agent_note TEXT);
CREATE INDEX IF NOT EXISTS needs_status ON needs(status);
CREATE TABLE IF NOT EXISTS log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  agent TEXT NOT NULL, action TEXT NOT NULL, detail TEXT, link TEXT);
CREATE INDEX IF NOT EXISTS log_ts ON log(ts DESC);
CREATE TABLE IF NOT EXISTS requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  area TEXT NOT NULL DEFAULT 'general', body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','seen','in_progress','done')),
  agent_note TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY, received_at TEXT NOT NULL, first_name TEXT, email_domain TEXT, topic TEXT, source TEXT,
  status TEXT NOT NULL DEFAULT 'new', reminder_at TEXT, note TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS kpis (key TEXT PRIMARY KEY, label TEXT NOT NULL, value REAL, unit TEXT, as_of TEXT, source TEXT, note TEXT);
-- v3: outbound links the hub shows ("Open in platform"). key = platform name, 'campaign:<platform>:<campaign>', 'agent:<Name>' or 'doc:<Name>' (label = doc path).
CREATE TABLE IF NOT EXISTS links (key TEXT PRIMARY KEY, label TEXT NOT NULL, url TEXT, updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')));
-- v6: operations deadlines (Today page). See tools/hub_migrate_v6.sql.
CREATE TABLE IF NOT EXISTS deadlines (
  id TEXT PRIMARY KEY, due TEXT NOT NULL, title TEXT NOT NULL, area TEXT, owner TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','done','dropped')),
  link TEXT, note TEXT, updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')));
CREATE INDEX IF NOT EXISTS deadlines_due ON deadlines(due);
-- v7 (2026-12-14): lead tracker columns, see tools/hub_migrate_v7.sql
-- ALTER TABLE leads ADD COLUMN full_name/email/work/handler/drive_url/last_in_at/last_out_at/last_followup_at TEXT; state TEXT NOT NULL DEFAULT 'open'
CREATE TABLE IF NOT EXISTS team_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')), channel TEXT NOT NULL CHECK (channel IN ('gemini','agents','hub')), from_agent TEXT NOT NULL, to_agent TEXT NOT NULL, subject TEXT, body TEXT NOT NULL, link TEXT, status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','seen','done')), reply_to TEXT, note TEXT, ref TEXT UNIQUE);
CREATE INDEX IF NOT EXISTS team_messages_ts ON team_messages (ts);
-- v11: ALTER TABLE finance_questions ADD COLUMN qbo TEXT ('to_post','posted','skip')
