// POST /api/hub/status  {type, id, status?, note?}
// Zain changes an item's status (and/or leaves a note for the agents) straight from the hub.
// Only whitelisted tables, columns and status values; the note goes to the agents' inbox as a comment.
import { guardPost, json, readJson, cleanText, logStmt, REF_RE } from "../../_shared/hub_api.js";

const NOW = "strftime('%Y-%m-%dT%H:%M:%SZ','now')";
const T = {
  deadline: { sql: `UPDATE deadlines SET status = ?2, updated_at = ${NOW} WHERE id = ?1`, st: ["open", "done", "dropped"], page: "home", ref: (id) => "deadline:" + id },
  lead: { sql: `UPDATE leads SET status = ?2, updated_at = ${NOW} WHERE id = ?1`, st: ["new", "drafted", "sent", "reviewing", "won", "lost", "closed"], page: "leads", ref: (id) => "lead:" + id },
  leadstate: { sql: `UPDATE leads SET state = ?2, updated_at = ${NOW} WHERE id = ?1`, st: ["open", "closed"], page: "leads", ref: (id) => "lead:" + id },
  decision: { sql: "UPDATE needs SET status = ?2 WHERE id = ?1", st: ["open", "done"], page: "board", ref: (id) => "need:" + id },
  request: { sql: `UPDATE requests SET status = ?2, updated_at = ${NOW} WHERE id = ?1`, st: ["new", "in_progress", "done"], page: "tasks", ref: (id) => "request:" + id },
  post: { sql: `UPDATE calendar_items SET status = ?2, updated_at = ${NOW} WHERE id = ?1`, st: ["planned", "draft", "scheduled", "published", "missed"], page: "calendar", ref: (id) => id },
  idea: { sql: `UPDATE board_items SET status = ?2, updated_at = ${NOW} WHERE id = ?1 AND kind = 'idea'`, st: ["proposed", "approved", "in_progress", "live", "done", "declined"], page: "board", ref: (id) => id },
};

export async function onRequestPost(ctx) {
  const bad = await guardPost(ctx);
  if (bad) return bad;
  let b;
  try { b = await readJson(ctx.request); } catch (e) { return json({ ok: false, error: "bad request" }, 400); }
  const t = T[b.type];
  const id = typeof b.id === "string" || typeof b.id === "number" ? String(b.id) : "";
  if (!t || !REF_RE.test(id)) return json({ ok: false, error: "unknown item" }, 400);
  const status = b.status === undefined || b.status === null || b.status === "" ? null : String(b.status);
  if (status !== null && !t.st.includes(status)) return json({ ok: false, error: "status must be one of: " + t.st.join(", ") }, 400);
  const note = b.note === undefined || b.note === null || b.note === "" ? null : cleanText(b.note, 4000);
  if (b.note && !note) return json({ ok: false, error: "note is too long (max 4000 characters)" }, 400);
  if (status === null && !note) return json({ ok: false, error: "nothing to change" }, 400);

  const db = ctx.env.HUB_DB, ref = t.ref(id), stmts = [];
  if (status !== null) stmts.push(db.prepare(t.sql).bind(id, status));
  if (status !== null && (b.type === "lead" || b.type === "leadstate")) stmts.push(db.prepare("INSERT INTO lead_events (lead_id, who, what) VALUES (?1, 'Zain', ?2)").bind(id, b.type === "leadstate" ? (status === "closed" ? "Closed the lead" : "Reopened the lead") : "Stage → " + status));
  if (note) stmts.push(db.prepare("INSERT INTO comments (page, item_ref, body, kind) VALUES (?1, ?2, ?3, 'comment')").bind(t.page, ref, (status ? "[status → " + status + "] " : "") + note));
  else if (status !== null) stmts.push(db.prepare("INSERT INTO comments (page, item_ref, body, kind, status) VALUES (?1, ?2, ?3, 'comment', 'done')").bind(t.page, ref, "[status → " + status + "] set by Zain in the hub"));
  stmts.push(logStmt(db, "status", `${b.type} ${id}${status ? " → " + status : ""}${note ? ": " + note.slice(0, 140) : ""}`));
  const res = await db.batch(stmts);
  if (status !== null && !(res[0].meta && res[0].meta.changes)) return json({ ok: false, error: "item not found" }, 404);
  return json({ ok: true, type: b.type, id, status, note, ref });
}

export function onRequest() {
  return json({ ok: false, error: "method not allowed" }, 405);
}
