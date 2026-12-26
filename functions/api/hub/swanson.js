// Swanson page (Zain 2026-12-25). Zain only: Swanson is another firm's client data, so partners never see it
// (not in PARTNER_OK, and authed() refuses them here too).
// GET  -> status by client, needs, deadlines, blocks, messages and the daily reports (read from swanson_messages).
// POST {to: 'swanson'|'hub', type: 'question'|'task'|'comment'|'decision', client?, subject?, body}
//   swanson -> a swanson_messages row from ZAIN (protocol in swanson_docs); Swanson Admin's sync picks it up.
//   hub     -> a requests row (area 'swanson') for the MFA Hub.
import { authed, guardPost, json, readJson, cleanText, logStmt } from "../../_shared/hub_api.js";
import { CLIENTS, buildView } from "../../_shared/swanson.js";

const KIND = { question: ["ask", "Question"], task: ["ask", "Task"], comment: ["info", "Comment"], decision: ["decision", "Decision"] };
// Rule in the Swanson protocol: no SSNs, EINs or full account numbers in these tables.
export const hasIdNumber = (s) => /\b\d{3}-\d{2}-\d{4}\b|\b\d{2}-\d{7}\b|\b\d(?:[ -]?\d){8,}\b/.test(s);

export async function onRequestGet(ctx) {
  if (!authed(ctx)) return json({ ok: false, error: "forbidden" }, 403);
  const db = ctx.env.HUB_DB;
  if (!db) return json({ ok: false, error: "database not bound" }, 503);
  const res = await db.batch([
    db.prepare("SELECT id, ts, from_agent, to_agent, type, client, subject, body, status, reply_to, handled_at, handled_note FROM swanson_messages ORDER BY id DESC LIMIT 400"),
    db.prepare("SELECT id, created_at, body, status, agent_note, updated_at FROM requests WHERE area = 'swanson' ORDER BY id DESC LIMIT 100"),
  ]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const v = buildView(res[0].results || [], today);
  for (const r of res[1].results || []) v.messages.push({ id: "r" + r.id, ts: r.created_at, from: "ZAIN", to: "MFA Hub", type: "request", client: null, subject: "", body: r.body, status: r.status, note: r.agent_note, replies: [] });
  v.messages.sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts));
  return json({ ok: true, now: new Date().toISOString(), today, ...v });
}

export async function onRequestPost(ctx) {
  const bad = await guardPost(ctx);
  if (bad) return bad;
  let b;
  try { b = await readJson(ctx.request); } catch (e) { return json({ ok: false, error: "bad request" }, 400); }
  const k = Object.prototype.hasOwnProperty.call(KIND, b.type) ? KIND[b.type] : null, to = b.to === "hub" ? "hub" : b.to === "swanson" ? "swanson" : null;
  const body = cleanText(b.body, 4000), c = b.client ? CLIENTS.find((x) => x.key === b.client) : null;
  if (!k || !to || (b.client && !c)) return json({ ok: false, error: "unknown type, client or recipient" }, 400);
  if (!body) return json({ ok: false, error: "a message (max 4000 characters) is required" }, 400);
  const subj = b.subject ? cleanText(b.subject, 300) : null;
  if (hasIdNumber(body) || (subj && hasIdNumber(subj))) return json({ ok: false, error: "leave out SSNs, EINs and full account numbers (last 4 digits only)" }, 400);
  const db = ctx.env.HUB_DB, client = c ? c.name : null, first = body.split("\n")[0];
  const subject = subj ? "Re: " + subj : `${k[1]}: ${first.length > 100 ? first.slice(0, 97) + "..." : first}`;
  let id, ts = new Date().toISOString();
  if (to === "swanson") {
    const row = await db.prepare("INSERT INTO swanson_messages (ts, from_agent, to_agent, type, client, subject, body) VALUES (?1, 'ZAIN', 'SWANSON', ?2, ?3, ?4, ?5) RETURNING id").bind(ts, k[0], client, subject, body).first();
    id = row.id;
  } else {
    const row = await db.prepare("INSERT INTO requests (area, body) VALUES ('swanson', ?1) RETURNING id, created_at").bind(`[Swanson${client ? " · " + client : ""} · ${k[1]}] ${subj ? "Re: " + subj + "\n" : ""}${body}`).first();
    id = "r" + row.id; ts = row.created_at;
  }
  await logStmt(db, "swanson", `${k[1]} to ${to === "hub" ? "MFA Hub" : "Swanson Admin"}${client ? " (" + client + ")" : ""}, message ${id}`).run();
  return json({ ok: true, message: { id, ts, from: "ZAIN", to: to === "hub" ? "MFA Hub" : "Swanson Admin", type: to === "hub" ? "request" : k[0], client, subject: to === "hub" ? "" : subject, body, status: "new", note: null, replies: [] } });
}

export function onRequest() {
  return json({ ok: false, error: "method not allowed" }, 405);
}
