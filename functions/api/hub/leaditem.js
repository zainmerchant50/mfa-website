// POST /api/hub/leaditem {id, status}  (Zain only) -> tick a client-work item done / reopen it.
import { guardPost, json, readJson, logStmt } from "../../_shared/hub_api.js";

export async function onRequestPost(ctx) {
  const bad = await guardPost(ctx);
  if (bad) return bad;
  let b;
  try { b = await readJson(ctx.request); } catch (e) { return json({ ok: false, error: "bad request" }, 400); }
  const id = Number(b.id);
  if (!Number.isInteger(id) || id < 1 || !["open", "done", "dropped"].includes(b.status)) return json({ ok: false, error: "id and status (open|done|dropped) required" }, 400);
  const db = ctx.env.HUB_DB;
  const res = await db.prepare("UPDATE lead_items SET status = ?2, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?1").bind(id, b.status).run();
  if (!(res.meta && res.meta.changes)) return json({ ok: false, error: "item not found" }, 404);
  const it = await db.prepare("SELECT lead_id, title FROM lead_items WHERE id = ?1").bind(id).first();
  await db.batch([logStmt(db, "item", `lead item ${id} → ${b.status}`)].concat(it ? [db.prepare("INSERT INTO lead_events (lead_id, who, what) VALUES (?1, ?2, ?3)").bind(it.lead_id, "Zain", (b.status === "done" ? "Done: " : b.status === "open" ? "Reopened: " : "Dropped: ") + String(it.title).slice(0, 110))] : []));
  return json({ ok: true, id, status: b.status });
}

export function onRequest() {
  return json({ ok: false, error: "method not allowed" }, 405);
}
