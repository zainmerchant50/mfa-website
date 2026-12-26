-- MFA Hub v9 (2026-12-26): links on every item (Zain: "include links like that for everywhere on the hub").
-- swanson_help.links = JSON [{"l":"Open email","u":"https://..."}], up to 5. Other pages use the existing `links` table:
--   key = the item ref: need:<id> | fin:<finance_questions id> | deadline:<id> | request:<id> | item:<lead_items id>; a second link = "<ref>#2".
--   Swanson client links: key = sw:<client key>:<n> (read only by /api/hub/swanson, never sent to other pages).
ALTER TABLE swanson_help ADD COLUMN links TEXT;
