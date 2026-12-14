// POST /api/hub/loopin {lead_id, on}  (Zain only) -> adds/removes "Bilal" in a lead's handler in one click.
// The Hub sync emails Bilal about new assignments (tools/hub_sync.md 2c); a log row 'loopin' marks it for that run.
import { guardPost, json, readJson, REF_RE, logStmt } from "../../_shared/hub_api.js";

export async function onRequestPost(ctx) {
  const bad = await guardPost(ctx);
  if (bad) return bad;
  let b;
  try { b = await readJson(ctx.request); } catch (e) { return json({ ok: false, error: "bad request" }, 400); }
  const id = typeof b.lead_id === "string" && REF_RE.test(b.lead_id) ? b.lead_id : null;
  if (!id) return json({ ok: false, error: "lead_id required" }, 400);
  const db = ctx.env.HUB_DB;
  const row = await db.prepare("SELECT handler FROM leads WHERE id = ?1").bind(id).first();
  if (!row) return json({ ok: false, error: "lead not found" }, 404);
  const parts = String(row.handler || "Zain").split("·").map((x) => x.trim()).filter(Boolean);
  const has = parts.some((p) => /^bilal$/i.test(p));
  let next = parts;
  if (b.on && !has) next = parts.concat("Bilal");
  if (!b.on && has) next = parts.filter((p) => !/^bilal$/i.test(p));
  const handler = next.length ? next.join(" · ") : "Zain";
  await db.batch([
    db.prepare("UPDATE leads SET handler = ?2, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE id = ?1").bind(id, handler),
    db.prepare("INSERT INTO lead_events (lead_id, who, what) VALUES (?1, ?2, ?3)").bind(id, "Zain", b.on ? "Looped in Bilal" : "Removed Bilal"),
    logStmt(db, b.on ? "loopin" : "loopout", `lead ${id}: Bilal ${b.on ? "looped in" : "removed"} (handler: ${handler})`),
  ]);
  return json({ ok: true, lead_id: id, handler });
}

export function onRequest() {
  return json({ ok: false, error: "method not allowed" }, 405);
}
