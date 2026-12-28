// "Last synced" + "Sync now" (Zain 2026-12-26). Zain only (authed() refuses partners).
// GET  -> { auto: true when the key is stored, last: {done_at, summary}, pending: {id, asked_at, status} | null, failed, runs: "Do it" presses }
// POST -> records one sync request (one at a time) and starts the runner (functions/_shared/hub_runner.js).
import { authed, guardPost, json, logStmt } from "../../_shared/hub_api.js";
import { startTask, hasKey, runRef } from "../../_shared/hub_runner.js";

// Hub keeper logged its syncs before the syncs table existed, so its log line counts too.
const LAST = "SELECT at AS done_at, summary FROM (SELECT done_at AS at, summary FROM syncs WHERE status = 'done' UNION ALL SELECT ts AS at, detail AS summary FROM log WHERE agent = 'Hub keeper' AND action = 'sync') WHERE at IS NOT NULL ORDER BY at DESC LIMIT 1";
const PENDING = "SELECT id, asked_at, status, CASE WHEN status = 'running' THEN summary END AS step FROM syncs WHERE status IN ('queued','running') AND asked_at >= strftime('%Y-%m-%dT%H:%M:%SZ','now','-3 hours') ORDER BY id DESC LIMIT 1";
const FAILED = "SELECT id, asked_at, summary FROM syncs WHERE status = 'failed' ORDER BY id DESC LIMIT 1";

const RUNS = "SELECT id, created_at, body, status, agent_note FROM requests WHERE body LIKE '[Do it] %' AND created_at >= strftime('%Y-%m-%dT%H:%M:%SZ','now','-30 days') ORDER BY id DESC LIMIT 200";

export async function onRequestGet(ctx) {
  if (!authed(ctx)) return json({ ok: false, error: "forbidden" }, 403);
  const db = ctx.env.HUB_DB;
  if (!db) return json({ ok: false, error: "database not bound" }, 503);
  const r = await db.batch([db.prepare(LAST), db.prepare(PENDING), db.prepare(FAILED), db.prepare(RUNS)]);
  const one = (i) => (r[i] && r[i].results && r[i].results[0]) || null;
  const last = one(0), f = one(2);
  const runs = {}; // newest press per item
  for (const q of (r[3] && r[3].results) || []) { const ref = runRef(q.body); if (ref && !runs[ref]) runs[ref] = { id: q.id, at: q.created_at, status: q.status, note: q.agent_note }; }
  return json({ ok: true, auto: hasKey(ctx.env), runs, last, pending: one(1), failed: f && (!last || f.asked_at > last.done_at) ? f : null });
}

export async function onRequestPost(ctx) {
  const bad = await guardPost(ctx);
  if (bad) return bad;
  const db = ctx.env.HUB_DB;
  // One at a time: the INSERT itself checks, so two quick presses can't start two runs.
  const row = await db.prepare("INSERT INTO syncs (asked_by, status) SELECT 'Zain', 'queued' WHERE NOT EXISTS (SELECT 1 FROM syncs WHERE status IN ('queued','running') AND asked_at >= strftime('%Y-%m-%dT%H:%M:%SZ','now','-3 hours')) RETURNING id, asked_at, status").first();
  if (!row) return json({ ok: true, already: true, pending: await db.prepare(PENDING).first() });
  const started = await startTask(ctx.env, `sync #${row.id}`, ctx.fetcher);
  if (started !== true) await db.prepare("INSERT INTO requests (area, body) VALUES ('general', ?1)").bind(`Sync the hub now (sync #${row.id}).`).run();
  await logStmt(db, "sync", started ? "Sync now: started" : "Sync now: waiting for the next hub check").run();
  return json({ ok: true, started: started === true, pending: row });
}

export function onRequest() {
  return json({ ok: false, error: "method not allowed" }, 405);
}
