// Swanson page (Zain 2026-12-25): turns Swanson Admin's daily digests into status by client, what needs Zain,
// deadlines and blocks. Pure functions, no I/O. The digests are plain text with fixed headings
// (NEWS BY CLIENT, DEADLINES, WAITING ON ZAIN, BLOCKED); anything not matched to a client lands under "Team and setup".
export const CLIENTS = [
  { key: "dc", name: "DeBruycker Charolais (DC)", re: /\bDC\b|DeBruycker|Charolais/ },
  { key: "barn", name: "Bar N Cattle", re: /\bBar N\b|Dinklage/ },
  { key: "eureka", name: "Eureka Gold Casino", re: /Eureka/ },
  { key: "kerri", name: "Kerri K LLC", re: /Kerri/ },
  { key: "hurraw", name: "Hurraw! Balm", re: /Hurraw/ },
  { key: "wicks", name: "John Wicks", re: /John Wicks|\bJW\b/ },
  { key: "geyer", name: "Geyer Farms", re: /Geyer/ },
  { key: "kw", name: "KW Land", re: /\bKW\b/ },
  { key: "jv", name: "JV Ranch", re: /\bJV\b/ },
  { key: "daryl", name: "Daryl Vandenacre", re: /Daryl/ },
  { key: "ev", name: "EV Ranch", re: /\bEV\b/ },
  { key: "vanag", name: "Van Ag", re: /Van Ag/ },
  { key: "ashley", name: "Ashley Edmisten (Covet)", re: /Ashley|Covet/ },
  { key: "carlson", name: "Carlson Fabrication", re: /Carlson/ },
  { key: "counter", name: "Counter Steer", re: /Counter Steer/ },
  { key: "maxine", name: "Maxine's Dream", re: /Maxine/ },
  { key: "colby", name: "Colby R Johns", re: /Colby/ },
  { key: "aakre", name: "Aakre Inc", re: /Aakre/ },
  { key: "snodgrass", name: "William Snodgrass", re: /Snodgrass/ },
  { key: "doublej", name: "Double J Ventures", re: /\bDouble J\b/ },
  { key: "team", name: "Team and setup", re: /(?!)/ },
];
const HEAD = [["news", /^NEWS BY CLIENT/], ["deadlines", /^DEADLINES/], ["waiting", /^WAITING ON ZAIN/], ["blocked", /^BLOCKED/]];
const TEAM_LABEL = /^(team|ops|setup|send|canopy|bjorn tab)\b/i;

export function match(text) { return CLIENTS.filter((c) => c.re.test(text)).map((c) => c.key); }

// split at a separator, but never inside parentheses
export function splitTop(s, sep) {
  const out = []; let depth = 0, cur = "";
  for (const ch of String(s)) {
    if (ch === "(") depth++; else if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === sep && !depth) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}
const tidy = (s) => { const t = String(s).trim().replace(/^[-–:;,.\s]+/, "").replace(/\s+/g, " ").replace(/[.;]$/, ""); return t ? t[0].toUpperCase() + t.slice(1) : ""; };

// "DC / Bar N (owner ADMIN): text" -> { label, rest }; no label when the first colon is far in or is part of a time (7:05 PM)
export function label(line) {
  const m = /^(.{1,70}?):\s+(\S.*)$/s.exec(line);
  return m ? { label: m[1].trim(), rest: m[2].trim() } : { label: "", rest: line };
}
// one news bullet -> short points: numbered "(1) … (2) …" first, otherwise sentences
export function points(text) {
  const parts = /\(1\)\s/.test(text) && /\(2\)\s/.test(text) ? text.split(/\s*\(\d{1,2}\)\s+/) : text.split(/(?<=(?:[a-z0-9)%"']|[A-Z]{2})[.!?])\s+(?=[A-Z"(])|(?<=\)\.)\s+(?=\d)/);
  return parts.map(tidy).filter((x) => x.length > 2);
}
function whose(lab, text) {
  if (lab && TEAM_LABEL.test(lab)) return ["team"];
  const a = lab ? match(lab) : [];
  return a.length ? a : match(text);
}

// what a label says besides client names: "DC / Bar N OWNER DECIDED" -> "OWNER DECIDED"; "" when it is only names
function beyondNames(lab) {
  let s = lab.replace(/\(owner [^)]*\)/i, "");
  for (const c of CLIENTS) s = s.replace(new RegExp(c.re.source, "g"), " ");
  s = s.replace(/\b(Cattle|Ranch|Land|Farms|Casino|Gold|LLC|Inc|K|Dream|'s|Team)\b/g, " ").replace(/^[\s+\/,&()'-]+|[\s+\/,&('-]+$/g, "").replace(/\s+/g, " ");
  if (!/\(/.test(s)) s = s.replace(/\)/g, "");
  return s.length > 3 ? s : "";
}

const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
// first and last date written in a string, e.g. "Fri 1/8/27", "~12/28", "12/25-1/1", "First week Jan", "Late Dec"
export function dates(s, ref) {
  const Y = +ref.slice(0, 4), M = +ref.slice(5, 7), out = [];
  const yr = (m, y) => (y ? (+y < 100 ? 2000 + +y : +y) : m < M - 6 ? Y + 1 : m > M + 6 ? Y - 1 : Y);
  for (const x of String(s).matchAll(/(?<![\d/$.,-])(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?![\d/])|-(\d{1,2})\/(\d{1,2})(?![\d/])/g)) {
    const m = +(x[1] || x[4]), d = +(x[2] || x[5]); if (m < 1 || m > 12 || d < 1 || d > 31) continue;
    out.push(iso(yr(m, x[3]), m, d));
  }
  const w = !out.length && /(first week|1st week|early|late)\s+(?:of\s+)?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.exec(s);
  if (w) {
    const m = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(w[2].toLowerCase()) + 1, y = yr(m);
    out.push(/late/i.test(w[1]) ? iso(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate()) : iso(y, m, 7));
  }
  return out;
}

export function parseDigest(body, day) {
  const sec = { news: [], deadlines: [], waiting: [], blocked: [] }; let cur = null;
  for (const raw of String(body || "").replace(/\r/g, "").split("\n")) {
    const line = raw.trim(); if (!line) continue;
    const h = HEAD.find((x) => x[1].test(line)); if (h) { cur = h[0]; continue; }
    if (/^(No )?MFA messages/i.test(line)) { cur = null; continue; }
    if (!cur) continue;
    if (/^[-•]\s*/.test(line)) sec[cur].push(line.replace(/^[-•]\s*/, "")); else if (sec[cur].length) sec[cur][sec[cur].length - 1] += " " + line; else sec[cur].push(line);
  }
  const out = { news: [], quiet: [], deadlines: [], waiting: [], blocked: [] };
  for (const b of sec.news) {
    const l = label(b);
    if (/^no change/i.test(l.label)) { out.quiet.push(...match(l.rest)); continue; }
    const cl = whose(l.label, l.label ? "" : b);
    const known = l.label && (cl.length || TEAM_LABEL.test(l.label));
    const own = /\(owner ([^)]+)\)/i.exec(l.label);
    const all = cl.length ? cl : ["team"], pts = points(known ? l.rest : b), more = known ? beyondNames(l.label) : "";
    if (more && pts.length) pts[0] = tidy(more) + ": " + pts[0];
    // a shared bullet ("DC + Bar N: … (3) Bar N: …"): a point that opens with one client's name belongs to that client
    for (const t of pts) {
      if (/^others?: no change$/i.test(t)) continue;
      const q = label(t), only = q.label && !beyondNames(q.label), hit = q.label && q.label.length < 45 ? match(q.label) : [];
      const k = only ? hit : all.length > 1 ? hit.filter((x) => all.includes(x)) : [];
      out.news.push({ clients: k.length ? k : all, points: [k.length && only ? tidy(q.rest) : t], owner: own ? own[1] : null });
    }
  }
  for (const b of sec.waiting) {
    const l = label(b), cl = l.label ? whose(l.label, "") : [], known = cl.length > 0; let last = null;
    for (const p of splitTop(known ? l.rest : b, ";")) {
      const own = known ? cl : match(p); const c = own.length ? own : last || ["team"]; if (!known && own.length) last = null;
      out.waiting.push({ clients: c, text: tidy(p) });
    }
  }
  for (const b of sec.deadlines) {
    const l = label(b), late = /past due|overdue/i.test(l.label), when = dates(l.label, day); let last = null;
    for (const p of splitTop(l.label ? l.rest : b, ";")) {
      const c = match(p), d = late || !when.length ? dates(p, day) : when; last = c.length ? c : last;
      out.deadlines.push({ clients: last || ["team"], text: tidy(p), when: late ? "" : l.label, late, due: d[0] || null, end: d[d.length - 1] || null });
    }
  }
  for (const b of sec.blocked) {
    const l = label(b); const c = l.label ? whose(l.label, l.rest) : match(b); const known = l.label && match(l.label).length;
    out.blocked.push({ clients: c.length ? c : ["team"], text: tidy(known ? l.rest : b) });
  }
  return out;
}

export const norm = (s) => String(s || "").toLowerCase().replace(/^re:\s*/, "").replace(/[^a-z0-9]+/g, " ").trim().slice(0, 80);
const DAY = 864e5, addD = (ymd, n) => new Date(Date.parse(ymd + "T12:00:00Z") + n * DAY).toISOString().slice(0, 10);

// rows = swanson_messages (any order); today = YYYY-MM-DD in ET
export function buildView(rows, today) {
  const daily = rows.filter((r) => r.type === "daily").sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts) || b.id - a.id);
  const parsed = daily.map((r) => {
    const m = /(\d{1,2})\/(\d{1,2})/.exec(r.subject || ""), y = String(r.ts).slice(0, 4);
    const day = m ? iso(+y, +m[1], +m[2]) : String(r.ts).slice(0, 10); return { id: r.id, ts: r.ts, day, ...parseDigest(r.body, day) };
  });
  const top = parsed[0] || null, sent = rows.filter((r) => r.to_agent === "SWANSON");
  const waiting = (top ? top.waiting : []).map((w, i) => {
    const hit = sent.filter((s) => /^re:/i.test(s.subject) && norm(s.subject) === norm(w.text)).sort((a, b) => b.id - a.id)[0];
    return { ...w, id: "w" + i, answer: hit ? { body: hit.body, ts: hit.ts, fresh: Date.parse(hit.ts) > Date.parse(top.ts) } : null };
  });
  const deadlines = (top ? top.deadlines : []).map((d) => {
    const range = d.end && d.end !== d.due; const eff = range && d.due < today ? d.end : d.due;
    return { ...d, eff, late: d.late || !!(eff && eff < today) };
  }).sort((a, b) => (b.late - a.late) || String(a.eff || "9").localeCompare(String(b.eff || "9")));
  const soon = addD(today, 7), has = (x, k) => x.clients.includes(k);
  const clients = CLIENTS.map((c, i) => {
    const hist = []; let owner = null;
    parsed.forEach((p) => { const n = p.news.filter((x) => has(x, c.key)); if (!owner) { const o = n.find((x) => x.owner); if (o) owner = o.owner; } if (n.length) hist.push({ day: p.day, points: n.flatMap((x) => x.points) }); });
    const dl = deadlines.filter((d) => has(d, c.key)), late = dl.filter((d) => d.late).length, open = waiting.filter((w) => has(w, c.key) && !(w.answer && w.answer.fresh)).length;
    const bl = top ? top.blocked.filter((b) => has(b, c.key)) : [], next = dl.find((d) => !d.late && d.eff) || null;
    const status = late ? "overdue" : open ? "needs you" : bl.length ? "blocked" : next && next.eff <= soon ? "due soon" : "quiet";
    return { key: c.key, name: c.name, order: i, status, owner, today: !!(top && hist[0] && hist[0].day === top.day), quietToday: !!(top && top.quiet.includes(c.key)), history: hist.slice(0, 12), needs: open, late, blocked: bl.length, next };
  });
  const replies = {}; rows.filter((r) => r.to_agent === "MFA" && r.type !== "daily" && r.reply_to).forEach((r) => (replies[r.reply_to] = replies[r.reply_to] || []).push({ id: r.id, ts: r.ts, subject: r.subject, body: r.body }));
  const messages = sent.map((r) => ({ id: r.id, ts: r.ts, from: r.from_agent, to: "Swanson Admin", type: r.type, client: r.client, subject: r.subject, body: r.body, status: replies[r.id] ? (replies[r.id].every((x) => /interim/i.test(x.subject)) ? "part answered" : "answered") : r.status, note: r.handled_note, replies: replies[r.id] || [] }));
  rows.filter((r) => r.to_agent === "MFA" && r.type !== "daily" && !r.reply_to).forEach((r) => messages.push({ id: r.id, ts: r.ts, from: "Swanson Admin", to: "MFA Hub", type: r.type, client: r.client, subject: r.subject, body: r.body, status: "received", note: null, replies: [] }));
  return {
    asOf: top ? top.ts : null, day: top ? top.day : null, parsedOk: !!(top && top.news.length && top.waiting.length),
    clients, waiting, deadlines, blocked: top ? top.blocked : [], messages,
    reports: daily.slice(0, 21).map((r, i) => ({ id: r.id, ts: r.ts, day: parsed[i].day, body: r.body })),
  };
}
