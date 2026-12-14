// POST /api/hub/draftopen {id, force?}  -> "I'm sending this draft": marks a Hub draft 'opened' by Zain or Bilal (a soft lock
// so both don't send it). It is NOT "sent": the Hub sync marks 'sent' only after it finds the sent email in Gmail.
import { json, readJson, sameOrigin, partnerOf, authed } from "../../_shared/hub_api.js";

const LOCK_MS = 3 * 3600e3;

export async function onRequestPost(ctx) {
  const partner = partnerOf(ctx), owner = authed(ctx);
  if (!partner && !owner) return json({ ok: false, error: "forbidden" }, 403);
  if (!sameOrigin(ctx.request)) return json({ ok: false, error: "cross-origin request refused" }, 403);
  const db = ctx.env.HUB_DB;
  if (!db) return json({ ok: false, error: "database not bound" }, 503);
  let b;
  try { b = await readJson(ctx.request); } catch (e) { return json({ ok: false, error: "bad request" }, 400); }
  const id = Number.isInteger(b.id) ? b.id : Number.isInteger(Number(b.id)) ? Number(b.id) : null;
  if (!id || id < 1) return json({ ok: false, error: "id required" }, 400);
  const who = partner || "Zain";
  const row = partner
    ? await db.prepare("SELECT d.* FROM hub_drafts d JOIN leads l ON l.id = d.lead_id WHERE d.id = ?1 AND instr(lower(COALESCE(l.handler,'')), lower(?2)) > 0").bind(id, partner).first()
    : await db.prepare("SELECT * FROM hub_drafts WHERE id = ?1").bind(id).first();
  if (!row) return json({ ok: false, error: "draft not found" }, 404);
  if (row.status === "sent" || row.status === "discarded") return json({ ok: false, error: "this draft was already " + row.status + (row.sent_by ? " by " + row.sent_by : "") }, 409);
  const fresh = row.opened_at && Date.now() - Date.parse(row.opened_at) < LOCK_MS;
  if (row.status === "opened" && row.opened_by && row.opened_by !== who && fresh && !b.force) {
    return json({ ok: false, conflict: true, error: `${row.opened_by} opened this to send at ${row.opened_at}. Check with them first.` }, 409);
  }
  await db.batch([
    db.prepare("UPDATE hub_drafts SET status = 'opened', opened_by = ?2, opened_at = strftime('%Y-%m-%dT%H:%M:%SZ','now'), updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?1").bind(id, who),
    db.prepare("INSERT INTO log (agent, action, detail) VALUES (?1, 'draft', ?2)").bind(who + " (hub)", `opened draft ${id} (${row.lead_id}) to send`),
    db.prepare("INSERT INTO lead_events (lead_id, who, what) VALUES (?1, ?2, ?3)").bind(row.lead_id, who, "Opened draft to send: " + String(row.label || row.subject || "").slice(0, 100)),
  ]);
  return json({ ok: true, id, opened_by: who });
}

export function onRequest() {
  return json({ ok: false, error: "method not allowed" }, 405);
}
