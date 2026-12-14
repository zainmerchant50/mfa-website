// POST /api/hub/thread  {lead_id, body}  -> a shared comment on a lead, visible to Zain AND the partner (Bilal).
// Partners may only post on leads whose handler names them. The agents read it (status 'new') and answer in agent_note.
import { json, readJson, cleanText, sameOrigin, partnerOf, authed, REF_RE } from "../../_shared/hub_api.js";

export async function onRequestPost(ctx) {
  const partner = partnerOf(ctx), owner = authed(ctx);
  if (!partner && !owner) return json({ ok: false, error: "forbidden" }, 403);
  if (!sameOrigin(ctx.request)) return json({ ok: false, error: "cross-origin request refused" }, 403);
  const db = ctx.env.HUB_DB;
  if (!db) return json({ ok: false, error: "database not bound" }, 503);
  let b;
  try { b = await readJson(ctx.request); } catch (e) { return json({ ok: false, error: "bad request" }, 400); }
  const id = typeof b.lead_id === "string" && REF_RE.test(b.lead_id) ? b.lead_id : null;
  const body = cleanText(b.body, 2000);
  if (!id || !body) return json({ ok: false, error: "lead_id and a comment (max 2000 characters) are required" }, 400);
  const lead = partner
    ? await db.prepare("SELECT id FROM leads WHERE id = ?1 AND instr(lower(COALESCE(handler,'')), lower(?2)) > 0").bind(id, partner).first()
    : await db.prepare("SELECT id FROM leads WHERE id = ?1").bind(id).first();
  if (!lead) return json({ ok: false, error: "lead not found" }, 404);
  const author = partner || "Zain";
  const row = await db.prepare("INSERT INTO comments (page, item_ref, body, kind, author) VALUES ('leads', ?1, ?2, 'shared', ?3) RETURNING id, created_at, status")
    .bind("lead:" + id, body, author).first();
  await db.batch([
    db.prepare("INSERT INTO log (agent, action, detail) VALUES (?1, 'thread', ?2)").bind(author + " (hub)", `lead ${id}: ${body.slice(0, 160)}`),
    db.prepare("INSERT INTO lead_events (lead_id, who, what) VALUES (?1, ?2, ?3)").bind(id, author, "Thread: " + body.slice(0, 120)),
  ]);
  return json({ ok: true, comment: { ...row, item_ref: "lead:" + id, body, author, kind: "shared", agent_note: null } });
}

export function onRequest() {
  return json({ ok: false, error: "method not allowed" }, 405);
}
