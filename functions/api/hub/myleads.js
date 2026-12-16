// GET /api/hub/myleads  -> read-only lead rows for a partner (Bilal): only leads whose handler names them.
// Zain (owner) can preview a partner's view with ?as=Bilal. No notes, drafts, comments or other tables.
import { json, partnerOf } from "../../_shared/hub_api.js";
import { PARTNERS } from "../../_shared/hub_auth.js";

const COLS = "id, received_at, full_name, first_name, email, work, topic, status, handler, drive_url, last_in_at, last_out_at, last_followup_at, state, next_step, next_due, el_status, el_url, el_label";

export async function onRequestGet(ctx) {
  let name = partnerOf(ctx);
  if (!name && ctx.data?.hubRole === "owner") {
    const as = new URL(ctx.request.url).searchParams.get("as") || Object.values(PARTNERS)[0];
    name = Object.values(PARTNERS).includes(as) ? as : null;
  }
  if (!name) return json({ ok: false, error: "forbidden" }, 403);
  const db = ctx.env.HUB_DB;
  if (!db) return json({ ok: false, error: "database not bound" }, 503);
  const r = await db.prepare(`SELECT ${COLS} FROM leads WHERE instr(lower(COALESCE(handler,'')), lower(?1)) > 0 ORDER BY received_at DESC LIMIT 300`).bind(name).all();
  const leads = r.results || [];
  let thread = [];
  if (leads.length) {
    const refs = leads.map((l) => "lead:" + l.id);
    const q = `SELECT id, created_at, item_ref, body, author, status, agent_note FROM comments WHERE kind = 'shared' AND item_ref IN (${refs.map((_, i) => "?" + (i + 1)).join(",")}) ORDER BY id LIMIT 2000`;
    thread = (await db.prepare(q).bind(...refs).all()).results || [];
  }
  let drafts = [];
  if (leads.length) {
    const ids = leads.map((l) => l.id);
    const q = `SELECT id, lead_id, to_addr, cc_addr, subject, body_text, label, created_at, status, opened_by, opened_at, sent_by, sent_at FROM hub_drafts WHERE lead_id IN (${ids.map((_, i) => "?" + (i + 1)).join(",")}) AND status IN ('ready','opened') ORDER BY created_at DESC LIMIT 200`;
    drafts = (await db.prepare(q).bind(...ids).all()).results || [];
  }
  let items = [];
  if (leads.length) {
    const ids = leads.map((l) => l.id);
    items = (await db.prepare(`SELECT id, lead_id, kind, title, due, owner, status, note FROM lead_items WHERE lead_id IN (${ids.map((_, i) => "?" + (i + 1)).join(",")}) AND (status = 'open' OR updated_at >= datetime('now','-14 days')) ORDER BY due LIMIT 500`).bind(...ids).all()).results || [];
  }
  let events = [];
  if (leads.length) {
    const ids = leads.map((l) => l.id);
    events = (await db.prepare(`SELECT id, lead_id, at, who, what FROM lead_events WHERE private = 0 AND lead_id IN (${ids.map((_, i) => "?" + (i + 1)).join(",")}) ORDER BY at DESC LIMIT 1000`).bind(...ids).all()).results || [];
  }
  const partnerEmail = Object.keys(PARTNERS).find((k) => PARTNERS[k] === name) || "";
  return json({ ok: true, partner: name, partnerEmail, now: new Date().toISOString(), leads, thread, drafts, items, events });
}

export function onRequest() {
  return json({ ok: false, error: "method not allowed" }, 405);
}
