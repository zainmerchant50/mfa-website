// POST /api/hub/run {ref: "deadline:<id>"} -> Zain pressed "Do it" on a hub item. Zain only.
// With {reply: "text"} it saves what he typed under the item (comments) and starts Claude on it ("[Reply] title (ref)").
// The title comes from the database, not from the browser. One open press per item.
import { guardPost, json, readJson, cleanText, logStmt } from "../../_shared/hub_api.js";
import { startTask } from "../../_shared/hub_runner.js";

export async function onRequestPost(ctx) {
  const bad = await guardPost(ctx);
  if (bad) return bad;
  let b;
  try { b = await readJson(ctx.request); } catch (e) { return json({ ok: false, error: "bad request" }, 400); }
  const m = /^deadline:([A-Za-z0-9_.\-]{1,120})$/.exec(String(b.ref || ""));
  if (!m) return json({ ok: false, error: "unknown item" }, 400);
  const db = ctx.env.HUB_DB, item = await db.prepare("SELECT title FROM deadlines WHERE id = ?1").bind(m[1]).first();
  if (!item || !item.title) return json({ ok: false, error: "item not found" }, 404);
  if (b.reply !== undefined) {
    const text = cleanText(b.reply, 4000);
    if (!text) return json({ ok: false, error: "a reply (max 4000 characters) is required" }, 400);
    const c = await db.prepare("INSERT INTO comments (page, item_ref, body, kind) VALUES ('home', ?1, ?2, 'comment') RETURNING id, created_at").bind(b.ref, text).first();
    const q = await db.prepare("INSERT INTO requests (area, body) VALUES ('general', ?1) RETURNING id").bind(`[Reply] ${String(item.title).slice(0, 300)} (${b.ref})`).first();
    const go = await startTask(ctx.env, `request #${q.id}`, ctx.fetcher);
    await logStmt(db, "reply", `#${q.id}: ${text.slice(0, 200)}${go ? "" : " (waiting for the next hub check)"}`).run();
    return json({ ok: true, started: go === true, id: q.id, comment_id: c.id, at: c.created_at });
  }
  const body = `[Do it] ${String(item.title).slice(0, 300)} (${b.ref})`;
  const row = await db.prepare("INSERT INTO requests (area, body) SELECT 'general', ?1 WHERE NOT EXISTS (SELECT 1 FROM requests WHERE body = ?1 AND status IN ('new','in_progress') AND created_at >= strftime('%Y-%m-%dT%H:%M:%SZ','now','-3 hours')) RETURNING id, created_at, status").bind(body).first();
  if (!row) return json({ ok: true, already: true });
  const started = await startTask(ctx.env, `request #${row.id}`, ctx.fetcher);
  await logStmt(db, "do it", `#${row.id}: ${String(item.title).slice(0, 200)}${started ? "" : " (waiting for the next hub check)"}`).run();
  return json({ ok: true, started: started === true, id: row.id });
}

export function onRequest() {
  return json({ ok: false, error: "method not allowed" }, 405);
}
