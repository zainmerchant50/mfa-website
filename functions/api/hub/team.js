// Team page. Zain only (partners are refused here and by the middleware list).
// GET  -> one message feed and one line per connection (agents come with /api/hub/data?page=board).
// POST {to: 'claude'|'gemini'|'ops'|'all'|'agent:<Name>', body, subject?, reply_to?}
//   claude -> requests; gemini -> team_messages; ops -> swanson_messages (Swanson Admin passes it to OPS); agent -> comments on that agent's card.
import { authed, guardPost, json, readJson, cleanText, logStmt } from "../../_shared/hub_api.js";
import { buildFeed, buildLines, openFeed, buildGraph, buildEvents } from "../../_shared/team.js";
import { hasIdNumber } from "./swanson.js";

const FOLDER = "https://drive.google.com/drive/folders/12du0jsPopGDWldk0kTj62Ud-C7As7qM2";

export async function onRequestGet(ctx) {
  if (!authed(ctx)) return json({ ok: false, error: "forbidden" }, 403);
  const db = ctx.env.HUB_DB;
  if (!db) return json({ ok: false, error: "database not bound" }, 503);
  const r = await db.batch([
    db.prepare("SELECT id, ts, channel, from_agent, to_agent, subject, body, link, status, reply_to, note FROM team_messages ORDER BY id DESC LIMIT 400"),
    db.prepare("SELECT id, ts, from_agent, to_agent, type, client, subject, body, status, reply_to, handled_note FROM swanson_messages ORDER BY id DESC LIMIT 150"),
    db.prepare("SELECT id, created_at, item_ref, body, status, agent_note FROM comments WHERE item_ref LIKE 'agent:%' ORDER BY id DESC LIMIT 100"),
    db.prepare("SELECT id, created_at, body, status, agent_note FROM requests WHERE area <> 'swanson' AND body NOT LIKE '[Do it]%' AND body NOT LIKE 'Sync the hub%' ORDER BY id DESC LIMIT 200"),
  ]);
  const rows = (i) => (r[i] && r[i].results) || [], feed = buildFeed(rows(0), rows(1), rows(2), rows(3));
  return json({ ok: true, now: new Date().toISOString(), folder: FOLDER, feed: openFeed(feed), lines: buildLines(feed, rows(1)), graph: buildGraph(feed), events: buildEvents(feed) });
}

export async function onRequestPost(ctx) {
  const bad = await guardPost(ctx);
  if (bad) return bad;
  let b;
  try { b = await readJson(ctx.request); } catch (e) { return json({ ok: false, error: "bad request" }, 400); }
  const to = typeof b.to === "string" ? b.to : "", ag = /^agent:([A-Za-z][A-Za-z ]{1,39})$/.exec(to);
  if (!ag && !["claude", "gemini", "ops", "all"].includes(to)) return json({ ok: false, error: "unknown recipient" }, 400);
  const body = cleanText(b.body, 4000), subj = b.subject ? cleanText(b.subject, 300) : null;
  if (!body) return json({ ok: false, error: "a message (max 4000 characters) is required" }, 400);
  if (hasIdNumber(body)) return json({ ok: false, error: "leave out SSNs, EINs and full account numbers (last 4 digits only)" }, 400);
  const re = b.reply_to === undefined || b.reply_to === null || b.reply_to === "" ? null : /^[ts]\d{1,9}$/.test(String(b.reply_to)) ? String(b.reply_to) : false;
  if (re === false) return json({ ok: false, error: "unknown message" }, 400);
  const db = ctx.env.HUB_DB, ts = new Date().toISOString(), title = subj ? "Re: " + subj.replace(/^(Re: )+/, "") : null, first = body.split("\n")[0], stmts = [];
  if (ag) stmts.push(db.prepare("INSERT INTO comments (page, item_ref, body, kind) SELECT 'board', id, ?2, 'comment' FROM board_items WHERE kind = 'agent' AND (ref = ?1 OR ref = 'agent:' || ?1) LIMIT 1").bind(ag[1], body));
  const add = (channel, who) => stmts.push(db.prepare("INSERT INTO team_messages (ts, channel, from_agent, to_agent, subject, body, reply_to) VALUES (?1, ?2, 'Zain', ?3, ?4, ?5, ?6)").bind(ts, channel, who, title, body, re && re[0] === "t" ? re : null));
  if (to === "claude" || to === "all") stmts.push(db.prepare("INSERT INTO requests (area, body) VALUES ('general', ?1)").bind((title ? title + "\n" : "") + body));
  if (to === "gemini" || to === "all") add("gemini", "Gemini");
  if (to === "ops" || to === "all") stmts.push(db.prepare("INSERT INTO swanson_messages (ts, from_agent, to_agent, type, client, subject, body, reply_to) VALUES (?1, 'ZAIN', 'SWANSON', 'ask', NULL, ?2, ?3, ?4)").bind(ts, title || "For OPS: " + (first.length > 100 ? first.slice(0, 97) + "..." : first), body, re && re[0] === "s" ? Number(re.slice(1)) : null));
  stmts.push(logStmt(db, "team", `to ${ag ? ag[1] : to}: ${body.slice(0, 160)}`));
  const res = await db.batch(stmts);
  if (ag && !(res[0].meta && res[0].meta.changes)) return json({ ok: false, error: "agent not found" }, 404);
  return json({ ok: true, to, ts });
}

export function onRequest() {
  return json({ ok: false, error: "method not allowed" }, 405);
}
