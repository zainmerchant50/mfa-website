-- MFA Hub v7 migration (applied 2026-12-14 on D1 "mfa-hub"): lead tracker (Zain 2026-12-14).
-- full name, email, work needed, who handles it, Drive folder, last message in/out, last follow-up, open/closed state.
ALTER TABLE leads ADD COLUMN full_name TEXT;
ALTER TABLE leads ADD COLUMN email TEXT;
ALTER TABLE leads ADD COLUMN work TEXT;
ALTER TABLE leads ADD COLUMN handler TEXT;
ALTER TABLE leads ADD COLUMN drive_url TEXT;
ALTER TABLE leads ADD COLUMN last_in_at TEXT;       -- last message FROM the lead (UTC ISO)
ALTER TABLE leads ADD COLUMN last_out_at TEXT;      -- last message FROM us (sent, not drafted)
ALTER TABLE leads ADD COLUMN last_followup_at TEXT; -- last follow-up we sent
ALTER TABLE leads ADD COLUMN state TEXT NOT NULL DEFAULT 'open'; -- 'open' | 'closed' (Zain's Close/Reopen button)
ALTER TABLE leads ADD COLUMN draft_url TEXT; ALTER TABLE leads ADD COLUMN draft_at TEXT; ALTER TABLE leads ADD COLUMN draft_label TEXT; -- v7b 2026-12-14: latest unsent Gmail draft per lead
-- v7c 2026-12-14: shared lead threads + next step
ALTER TABLE comments ADD COLUMN author TEXT;
ALTER TABLE leads ADD COLUMN next_step TEXT;
ALTER TABLE leads ADD COLUMN next_due TEXT;
-- v7d 2026-12-14: hub_drafts (see live D1 schema)
-- v7e 2026-12-14: leads.el_status, lead_items, lead_events (see live D1)
