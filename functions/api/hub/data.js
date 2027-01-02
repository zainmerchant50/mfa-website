// GET /api/hub/data?page=home|board|calendar|ads|finance|leads|tasks|log  -> the rows a Hub page shows, plus its comments.
import { json, authed, PAGES, parseSuggestions } from "../../_shared/hub_api.js";

const parse = (s) => { try { return JSON.parse(s || "{}"); } catch (e) { return {}; } };
const sugg = (rows) => rows.map((r) => ({ ...r, suggestions: parseSuggestions(r.suggestions) }));

const Q = {
  kpis: "SELECT key, label, value, unit, as_of, source, note FROM kpis ORDER BY key",
  leads: "SELECT id, received_at, first_name, email_domain, topic, source, status, reminder_at, note, updated_at, full_name, email, work, handler, drive_url, last_in_at, last_out_at, last_followup_at, state, draft_url, draft_at, draft_label, next_step, next_due, el_status, el_url, el_label FROM leads ORDER BY received_at DESC LIMIT 500",
  ads: "SELECT date, platform, campaign, window_days, impressions, clicks, spend, conversions, source, updated_at FROM ads_metrics WHERE date >= date('now','-60 days') ORDER BY date DESC, platform LIMIT 3000",
  needs: "SELECT id, created_at, source, agent, title, detail, ref, suggestions, status, answer, answered_at, agent_note FROM needs WHERE status <> 'done' ORDER BY CASE status WHEN 'open' THEN 0 WHEN 'new' THEN 1 WHEN 'seen' THEN 2 ELSE 3 END, created_at DESC LIMIT 300",
  finance: "SELECT id, created_at, question, suggested_answer, suggestions, status, zain_answer, answered_at, agent_note, kind, qbo, confidence, auto_posted_at FROM finance_questions ORDER BY CASE status WHEN 'open' THEN 0 WHEN 'new' THEN 1 WHEN 'seen' THEN 2 ELSE 3 END, created_at DESC, id LIMIT 1000",
  // answered, still to be booked in QuickBooks (v11: replaces the old Finance Review board)
  toPost: "SELECT id, question, zain_answer, agent_note, answered_at FROM finance_questions WHERE qbo = 'to_post' ORDER BY id LIMIT 300",
  financeOpen: "SELECT id, created_at, question, suggested_answer, suggestions, status, zain_answer, answered_at, agent_note, kind, confidence, auto_posted_at FROM finance_questions WHERE status IN ('open','new','seen') ORDER BY CASE status WHEN 'open' THEN 0 ELSE 1 END, id LIMIT 500",
  agents: "SELECT id, ref, agent, title, status, at, data, updated_at FROM board_items WHERE kind = 'agent' AND COALESCE(status, '') <> 'Closed' ORDER BY agent",
  ideas: "SELECT id, ref, agent, title, status, at, data, updated_at FROM board_items WHERE kind = 'idea' AND COALESCE(status, '') NOT IN ('declined','done','dropped','live') ORDER BY at DESC LIMIT 500",
  activity: "SELECT id, ref, agent, title, at FROM board_items WHERE kind = 'activity' AND at >= datetime('now','-62 days') ORDER BY at DESC LIMIT 1000",
  topPosts: "SELECT id, date, platform, title, impressions, clicks, engagements, leads, link FROM calendar_items WHERE impressions IS NOT NULL AND date >= date('now','-31 days') ORDER BY impressions DESC LIMIT 500",
  calSince: "SELECT MIN(date) AS min_date FROM calendar_items",
  logRecent: "SELECT id, ts, agent, action, detail, link FROM log WHERE ts >= datetime('now','-62 days') ORDER BY ts DESC, id DESC LIMIT 3000",
  logMin: "SELECT MIN(ts) AS min_ts FROM log",
  calendar: "SELECT * FROM calendar_items WHERE date >= date('now','-90 days') AND COALESCE(status, '') <> 'dropped' ORDER BY date, time LIMIT 3000",
  log: "SELECT id, ts, agent, action, detail, link FROM log ORDER BY ts DESC, id DESC LIMIT 100",
  agentRuns: "SELECT agent, MAX(ts) AS last, SUM(CASE WHEN ts >= datetime('now','-7 days') THEN 1 ELSE 0 END) AS n7 FROM log WHERE ts >= datetime('now','-60 days') GROUP BY agent",
  requests: "SELECT id, created_at, area, body, status, agent_note, updated_at FROM requests ORDER BY CASE status WHEN 'done' THEN 1 ELSE 0 END, id DESC LIMIT 500",
  allComments: "SELECT id, created_at, page, item_ref, body, kind, status, agent_note FROM comments ORDER BY id DESC LIMIT 500",
  links: "SELECT key, label, url FROM links WHERE key NOT LIKE 'sw:%' ORDER BY key LIMIT 1500",
  // v6 Today page (operations): dated items + the next two weeks of content across every channel
  deadlines: "SELECT id, due, title, area, owner, status, link, note, action, updated_at FROM deadlines WHERE status = 'open' ORDER BY due, id LIMIT 300",
  calNext: "SELECT id, date, time, platform, title, status, link, note FROM calendar_items WHERE COALESCE(status, '') <> 'dropped' AND date >= date('now','-1 day') AND date <= date('now','+15 days') ORDER BY date, time LIMIT 1000",
  // v3 shell (Zain 2026-11-20: "i dont see everything... not easily navigatable"): sidebar badges + the Everything page
  counts: "SELECT (SELECT COUNT(*) FROM needs WHERE status IN ('open','new')) AS needs, (SELECT COUNT(*) FROM deadlines WHERE status = 'open' AND due < date('now','-5 hours')) AS late, (SELECT COUNT(*) FROM deadlines WHERE status = 'open' AND due <= date('now','+7 days')) AS due7, (SELECT COUNT(*) FROM leads WHERE state = 'open') AS leads, (SELECT COUNT(*) FROM requests WHERE status <> 'done') AS reqs, (SELECT COUNT(*) FROM calendar_items WHERE date >= date('now','-5 hours') AND date <= date('now','+6 days')) AS posts7",
  deadlinesAll: "SELECT id, due, title, area, owner, status, link, note, action, updated_at FROM deadlines WHERE status = 'open' OR updated_at >= datetime('now','-30 days') ORDER BY CASE status WHEN 'open' THEN 0 ELSE 1 END, due, id LIMIT 500",
  drafts: "SELECT id, lead_id, gmail_draft_id, gmail_url, from_addr, to_addr, cc_addr, subject, body_text, label, created_at, status, opened_by, opened_at, sent_by, sent_at, sent_check FROM hub_drafts WHERE status IN ('ready','opened') ORDER BY created_at DESC LIMIT 200",
  leadItems: "SELECT id, lead_id, kind, title, due, owner, status, note, updated_at FROM lead_items WHERE status = 'open' ORDER BY due LIMIT 500",
  leadEvents: "SELECT id, lead_id, at, who, what, private FROM lead_events WHERE at >= datetime('now','-120 days') ORDER BY at DESC LIMIT 2000",
  leadsAll: "SELECT id, received_at, first_name, full_name, email_domain, topic, source, status, state, reminder_at, note, updated_at FROM leads ORDER BY received_at DESC LIMIT 200",
  // daily account totals per platform (window_days = 1) for "Totals by period" on the calendar
  metricsDaily: "SELECT date, platform, campaign, impressions, clicks FROM ads_metrics WHERE window_days = 1 AND date >= date('now','-400 days') ORDER BY date LIMIT 5000",
  needsAll: "SELECT id, created_at, source, agent, title, detail, ref, suggestions, status, answer, answered_at, agent_note FROM needs ORDER BY CASE WHEN status IN ('open','new') THEN 0 ELSE 1 END, id DESC LIMIT 300",
  // Closed page (Zain, Dec 31, 2026: "keep it all in a closed section so if i want to see whats closed out i can look at that"). One shape for every table: type, id, at, title, status, who, note.
  closedDeadlines: "SELECT 'deadline' AS type, id, updated_at AS at, title, status, owner AS who, note FROM deadlines WHERE status <> 'open' ORDER BY updated_at DESC LIMIT 1000",
  closedNeeds: "SELECT 'decision' AS type, id, COALESCE(answered_at, created_at) AS at, title, status, agent AS who, COALESCE('Your answer: ' || answer || char(10), '') || COALESCE(agent_note, '') AS note FROM needs WHERE status = 'done' ORDER BY 3 DESC LIMIT 1000",
  closedRequests: "SELECT 'request' AS type, id, COALESCE(updated_at, created_at) AS at, body AS title, status, area AS who, agent_note AS note FROM requests WHERE status = 'done' ORDER BY 3 DESC LIMIT 1000",
  closedNotes: "SELECT 'note' AS type, id, created_at AS at, body AS title, status, item_ref AS who, agent_note AS note FROM comments WHERE status = 'done' AND body NOT LIKE '[status → %' ORDER BY created_at DESC LIMIT 1000",
  closedMessages: "SELECT 'message' AS type, id, ts AS at, COALESCE(NULLIF(subject, ''), body) AS title, status, from_agent || ' to ' || to_agent AS who, body AS note FROM team_messages WHERE status = 'done' ORDER BY ts DESC LIMIT 1000",
  closedLeads: "SELECT 'lead' AS type, id, COALESCE(updated_at, received_at) AS at, COALESCE(full_name, first_name, 'Lead') || COALESCE(' · ' || topic, '') AS title, status, handler AS who, note FROM leads WHERE state = 'closed' ORDER BY 3 DESC LIMIT 500",
  closedItems: "SELECT 'lead task' AS type, i.id, i.updated_at AS at, COALESCE(l.full_name || ': ', '') || i.title AS title, i.status, i.owner AS who, i.note FROM lead_items i LEFT JOIN leads l ON l.id = i.lead_id WHERE i.status <> 'open' ORDER BY i.updated_at DESC LIMIT 1000",
  closedPosts: "SELECT 'post' AS type, id, date AS at, title, status, platform AS who, note FROM calendar_items WHERE status = 'dropped' ORDER BY date DESC LIMIT 500",
  closedBoard: "SELECT kind AS type, id, COALESCE(updated_at, at) AS at, CASE kind WHEN 'agent' THEN agent || COALESCE(': ' || title, '') ELSE title END AS title, status, agent AS who, '' AS note FROM board_items WHERE (kind = 'agent' AND status = 'Closed') OR (kind = 'idea' AND status IN ('declined','done','dropped','live')) ORDER BY 3 DESC LIMIT 500",
  closedFinance: "SELECT 'finance' AS type, id, COALESCE(answered_at, created_at) AS at, question AS title, status, 'Finance' AS who, COALESCE('Your answer: ' || zain_answer || char(10), '') || COALESCE(agent_note, '') AS note FROM finance_questions WHERE status = 'done' ORDER BY 3 DESC LIMIT 1000",
};

export async function onRequestGet(ctx) {
  if (!authed(ctx)) return json({ ok: false, error: "forbidden" }, 403);
  const db = ctx.env.HUB_DB;
  if (!db) return json({ ok: false, error: "database not bound" }, 503);
  const page = new URL(ctx.request.url).searchParams.get("page");
  if (!PAGES.includes(page)) return json({ ok: false, error: "unknown page" }, 400);

  const want = {
    home: ["kpis", "leads", "needs", "financeOpen", "agents", "calNext", "deadlines", "requests", "links"],
    // needs + deadlines + calNext: the Team stage answers decisions, closes Zain's deadlines and shows the day (Zain 2027-01-02)
    board: ["agents", "ideas", "logRecent", "logMin", "needs", "deadlines", "calNext", "links"],
    calendar: ["calendar", "calSince", "metricsDaily", "links"],
    ads: ["ads", "kpis", "links"],
    finance: ["finance", "toPost", "needs", "links"],
    leads: ["leads", "drafts", "leadItems", "leadEvents", "links"],
    tasks: ["requests", "allComments", "needs", "links"],
    log: ["log"],
    controls: ["leads", "leadItems", "deadlines", "needs", "financeOpen", "drafts", "agentRuns", "links"],
    closed: ["closedDeadlines", "closedNeeds", "closedRequests", "closedNotes", "closedMessages", "closedLeads", "closedItems", "closedPosts", "closedBoard", "closedFinance", "links"],
    all: ["deadlinesAll", "leadsAll", "needsAll", "requests", "calNext", "agents", "ideas", "links"],
  }[page];
  want.push("counts");
  const stmts = want.map((k) => db.prepare(Q[k]));
  stmts.push(page === "all"
    ? db.prepare("SELECT id, created_at, item_ref, body, kind, status, agent_note FROM comments ORDER BY id DESC LIMIT 1500")
    : db.prepare("SELECT id, created_at, item_ref, body, kind, status, agent_note, author FROM comments WHERE page = ?1 ORDER BY id DESC LIMIT 1000").bind(page));
  const res = await db.batch(stmts);
  const out = { ok: true, page, now: new Date().toISOString() };
  want.forEach((k, i) => { out[k] = res[i].results || []; });
  out.comments = res[res.length - 1].results || [];
  if (page === "closed") { out.closed = want.filter((k) => /^closed/.test(k)).flatMap((k) => { const r = out[k]; delete out[k]; return r; }).sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))); }
  if (out.counts) out.counts = out.counts[0] || {};
  if (out.agents) out.agents = out.agents.map((r) => ({ ...r, data: parse(r.data) }));
  if (out.ideas) out.ideas = out.ideas.map((r) => ({ ...r, data: parse(r.data) }));
  for (const k of ["needs", "needsAll", "finance", "financeOpen"]) if (out[k]) out[k] = sugg(out[k]);
  return json(out);
}

export function onRequest() {
  return json({ ok: false, error: "method not allowed" }, 405);
}
