// Team page (Zain 2026-12-29): one conversation across MFA Admin (Claude), Gemini, OPS and the other agents.
// Sources: team_messages (Gemini + agents), swanson_messages (OPS, through Swanson Admin), requests (Zain to MFA Admin), comments on agent:<Name>.
// This is the only place these conversations are listed; the Swanson page keeps the reports and drafts.
const iso = (s) => { const t = Date.parse(s); return isNaN(t) ? null : new Date(t).toISOString(); };
const NAME = { ZAIN: "Zain", MFA: "MFA Admin", "MFA HUB": "MFA Admin", SWANSON: "Swanson Admin", OPS: "OPS" };
export const nice = (n) => NAME[String(n || "").toUpperCase()] || String(n || "");
const LABEL = { compliance: "Compliance", TaxSavings: "Tax savings", SocialComments: "Social comments", LeadEngine: "Lead engine" };

export function buildFeed(team, ops, comments, requests = []) {
  const m = [];
  for (const r of team) m.push({ id: "t" + r.id, ts: iso(r.ts), channel: r.channel, from: nice(r.from_agent), to: nice(r.to_agent), subject: r.subject || "", body: r.body, link: r.link || null, status: r.status, note: r.note || null, reply_to: r.reply_to || null });
  for (const r of ops) {
    if (/^(draft|daily)$/.test(r.type)) continue; // those live on the Swanson page
    m.push({ id: "s" + r.id, ts: iso(r.ts), channel: "ops", from: nice(r.from_agent), to: nice(r.to_agent), subject: [r.client, r.subject].filter(Boolean).join(" · "), body: r.body, link: null,
      status: r.status === "handled" ? "done" : r.status, note: String(r.from_agent).toUpperCase() === "ZAIN" ? r.handled_note || null : null, reply_to: r.reply_to ? "s" + r.reply_to : null });
  }
  for (const r of comments) m.push({ id: "c" + r.id, ts: iso(r.created_at), channel: "agents", from: "Zain", to: (LABEL[r.item_ref.replace(/^(agent:)+/, "")] || r.item_ref.replace(/^(agent:)+/, "")), subject: "", body: r.body, link: null, status: r.status, note: r.agent_note || null, reply_to: null });
  for (const r of requests) m.push({ id: "q" + r.id, ts: iso(r.created_at), channel: "hub", from: "Zain", to: "MFA Admin", subject: "", body: r.body, link: null, status: r.status, note: r.agent_note || null, reply_to: null });
  // threads: a reply sits under the message it answers; newest activity first
  const by = {}; m.forEach((x) => { by[x.id] = x; x.replies = []; });
  const root = (x) => { let n = 0; while (x.reply_to && by[x.reply_to] && by[x.reply_to] !== x && n++ < 20) x = by[x.reply_to]; return x; };
  const tops = []; m.forEach((x) => { const r = root(x); if (r === x) tops.push(x); else r.replies.push(x); });
  tops.forEach((x) => { x.replies.sort((a, b) => (a.ts < b.ts ? -1 : 1)); x.at = x.replies.reduce((a, r) => (r.ts > a ? r.ts : a), x.ts); });
  return tops.sort((a, b) => (a.at < b.at ? 1 : -1));
}

// one line per connection: last word each way and what still waits for an answer
export function buildLines(feed, ops = []) {
  const flat = feed.flatMap((x) => [x, ...x.replies]), last = (f) => flat.filter(f).map((x) => x.ts).sort().pop() || null, digest = ops.filter((r) => r.type === "daily").map((r) => iso(r.ts)).sort().pop() || null;
  return [["gemini", (x) => x.from === "Gemini"], ["ops", (x) => /^(OPS|Swanson Admin)$/.test(x.from)]].map(([ch, theirs]) => ({
    channel: ch, heard: [last((x) => x.channel === ch && theirs(x)), ch === "ops" ? digest : null].filter(Boolean).sort().pop() || null, told: last((x) => x.channel === ch && !theirs(x)),
    waiting: flat.filter((x) => x.channel === ch && !theirs(x) && x.status === "new").length }));
}

// Who talks to whom, for the team map (Zain, Dec 31, 2026): one row per pair, last 14 days, closed messages included.
export function buildGraph(feed, now = Date.now()) {
  const g = {};
  for (const x of feed.flatMap((m) => [m, ...m.replies])) {
    if (!x.ts || !x.from || !x.to || x.from === x.to || Date.parse(x.ts) < now - 14 * 864e5) continue;
    const k = [x.from, x.to].sort().join("|"), e = g[k] || (g[k] = { a: x.from, b: x.to, n: 0, waiting: 0, last: "", from: "", text: "" });
    e.n++; if (x.status === "new") e.waiting++;
    if (x.ts > e.last) { e.last = x.ts; e.from = x.from; e.text = String(x.subject || x.body || "").split("\n")[0].slice(0, 160); }
  }
  return Object.values(g).sort((a, b) => (a.last < b.last ? 1 : -1));
}

// The messages behind the map, oldest first: they move along the lines and can be replayed.
export function buildEvents(feed, now = Date.now(), max = 150) {
  return feed.flatMap((m) => [m, ...m.replies]).filter((x) => x.ts && x.from && x.to && x.from !== x.to && Date.parse(x.ts) > now - 14 * 864e5)
    .sort((a, b) => (a.ts < b.ts ? -1 : 1)).slice(-max).map((x) => ({ ts: x.ts, from: x.from, to: x.to, status: x.status, text: String(x.subject || x.body || "").slice(0, 220) }));
}

// Closed conversations drop off the page a day after the last message (Zain, Dec 31, 2026: no need to see closed items).
export function openFeed(feed, now = Date.now()) {
  return feed.filter((x) => [x, ...x.replies].some((m) => m.status !== "done") || Date.parse(x.at) > now - 864e5);
}
