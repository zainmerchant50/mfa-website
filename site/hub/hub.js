/* MFA Hub v2 (private). All data comes from /api/hub/* and goes on the page with textContent / SVG attributes only. */
(function () {
  "use strict";
  var PAGE = document.body.getAttribute("data-page");
  var TZ = "America/New_York";
  var SVGNS = "http://www.w3.org/2000/svg";
  var COLORS = { "Google Ads": "#10233F", "Pinterest Ads": "#B08D3F", "Fiverr Ads": "#2f6f4e", "Etsy Ads": "#9a5d0c", Instagram: "#8a4f7d", Facebook: "#2c4f86", TikTok: "#151515", LinkedIn: "#1f6f9a", "YouTube Shorts": "#b3261e", Pinterest: "#D8B769" };
  var PALETTE = ["#10233F", "#B08D3F", "#2c4f86", "#2f6f4e", "#8a4f7d", "#b3261e", "#1f6f9a", "#9a5d0c", "#5b6573", "#D8B769"];
  var $ = function (id) { return document.getElementById(id); };

  // ---------- DOM helpers (text only) ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = String(text); return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) { var k = arguments[i]; if (k === null || k === undefined || k === false) continue; p.appendChild(typeof k === "string" ? document.createTextNode(k) : k); } return p; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); return n; }
  function btn(cls, text, fn) { var b = el("button", cls, text); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; }
  function svg(tag, attrs) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) if (attrs[k] !== undefined) e.setAttribute(k, String(attrs[k])); return e; }
  var HL = window.HubLinks, LINKS = {}, H = HL.parseHash(location.hash), DATA = null;
  // outbound: https only (HubLinks.safeUrl), new tab, no opener/referrer; an unexpected host is shown next to the label
  function link(url, label) { var u = HL.safeUrl(url); if (!u) return null; var a = el("a", "ext", (label || "open") + (HL.known(u) ? "" : " (" + HL.host(u) + ")")); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; }
  function ext(lk, label) { return lk ? link(lk.url, (label || lk.label) + " ↗") : null; }
  // in-hub link (href always comes from HubLinks.route)
  function hl(text, href, cls) { var a = el("a", "dl" + (cls ? " " + cls : ""), text); a.href = href; return a; }
  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }
  function setHash(p) { var q = HL.qs(p); if (q !== location.hash.replace(/^#/, "")) location.hash = q; }
  function pill(s) { return el("span", "pill " + String(s || "").replace(/[^A-Za-z_]/g, ""), String(s || "—").replace(/_/g, " ")); }
  // his own answers, notes and requests: "new" means new to the agents, which read backwards to him (Zain 2026-12-26: "why does it say new when I SENT it")
  var SENT_NICE = { "new": "Sent", seen: "Picked up", in_progress: "Working on it", done: "Done" };
  function mpill(s) { var p = pill(s); if (Object.prototype.hasOwnProperty.call(SENT_NICE, s)) { p.textContent = SENT_NICE[s]; p.title = s === "new" ? "Sent. No agent has read it yet." : s === "seen" ? "An agent has read it." : ""; } return p; }
  // ---------- status: one clean set of groups + edit in place (Zain 2026-11-29: "status is too messed up") ----------
  var SG_LABEL = { overdue: "Overdue", open: "Open", "in progress": "In progress", waiting: "Waiting on them", blocked: "Blocked", done: "Done", closed: "Closed", active: "Active (not done or closed)" };
  function sgroup(type, s) {
    s = String(s || "").toLowerCase();
    if (s === "overdue") return "overdue";
    if (s === "blocked") return "blocked";
    if (/^(done|published|won|live|answered|posted|auto_posted)$/.test(s)) return "done";
    if (/^(closed|dropped|declined|lost|missed|archived|test|failed)$/.test(s)) return "closed";
    if (s === "sent") return type === "lead" ? "waiting" : "done";
    if (/^(in_progress|drafted|scheduled|seen|assigned|working|at risk)$/.test(s)) return "in progress";
    return "open";
  }
  function gpill(type, s) { var g = sgroup(type, s), p = el("span", "pill g-" + g.replace(/ /g, "_"), SG_LABEL[g]); p.title = "Status: " + String(s || "—").replace(/_/g, " "); return p; }
  var EDIT_ST = { deadline: ["open", "done", "dropped"], lead: ["new", "drafted", "sent", "reviewing", "won", "lost", "closed"], decision: ["open", "done"], request: ["new", "in_progress", "done"],
    post: ["planned", "draft", "scheduled", "published", "missed"], idea: ["proposed", "approved", "in_progress", "live", "done", "declined"] };
  var ST_NICE = { open: "Open", done: "Done", dropped: "Closed (dropped)", new: "New", drafted: "Reply drafted", sent: "Sent · waiting on them", reviewing: "With us · reviewing", won: "Won (client)", lost: "Lost", closed: "Closed",
    in_progress: "In progress", planned: "Planned", draft: "Draft", scheduled: "Scheduled", published: "Published", missed: "Missed", proposed: "Proposed", approved: "Approved", live: "Live", declined: "Declined" };
  // <select> that saves the new status right away (POST /api/hub/status); onSaved(newStatus) lets the caller refresh its row
  function statusEdit(type, id, cur, onSaved) {
    var opts = EDIT_ST[type]; if (!opts || id === undefined || id === null || id === "") return null;
    var w = el("span", "st-edit"), s = el("select", "fld st-sel"), msg = el("span", "st-msg");
    s.setAttribute("aria-label", "Change status");
    if (opts.indexOf(cur) < 0) { var o0 = new Option((ST_NICE[cur] || String(cur || "—").replace(/_/g, " ")) + " (current)", cur || ""); o0.disabled = true; s.appendChild(o0); }
    opts.forEach(function (v) { s.appendChild(new Option(ST_NICE[v] || v, v)); });
    s.value = cur || "";
    s.addEventListener("change", function () {
      var v = s.value; s.disabled = true; msg.className = "st-msg muted"; msg.textContent = "Saving…";
      post("/api/hub/status", { type: type, id: String(id), status: v }).then(function () { msg.className = "st-msg ok-msg"; msg.textContent = "Saved ✓"; cur = v; if (onSaved) onSaved(v); })
        .catch(function (e) { msg.className = "st-msg err-msg"; msg.textContent = "Not saved (" + e.message + ")"; s.value = cur || ""; }).then(function () { s.disabled = false; });
    });
    return add(w, s, msg);
  }
  function statusCell(type, id, cur, shown) {
    var w = el("div", "st-cell"), p = gpill(type, shown || cur);
    add(w, p, statusEdit(type, id, cur, function (v) { var np = gpill(type, v); w.insertBefore(np, p); w.removeChild(p); p = np; }));
    return w;
  }
  // web addresses inside plain text become links (HubLinks.linkify); each opens in a new tab, so closing it lands back on the hub
  function aOut(u, text) { var a = el("a", "ext", text); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; a.addEventListener("click", function (e) { e.stopPropagation(); }); return a; }
  function lt(tag, cls, text) { var n = el(tag, cls); HL.linkify(text).forEach(function (x) { n.appendChild(x.u ? aOut(x.u, x.t) : document.createTextNode(x.t)); }); return n; }
  // the row of links under an item: exact ones saved for it, then the email or app its words name
  function chipLinks(list) { if (!list || !list.length) return null; var w = el("div", "lk-row"); list.forEach(function (x) { var u = HL.safeUrl(x.url || x.u); if (u) w.appendChild(aOut(u, (x.label || x.l) + " ↗")); }); return w.childNodes.length ? w : null; }
  function linkRow(ref, text) { return chipLinks(HL.itemLinks(LINKS, ref, text)); }
  function clip(text) { var d = lt("div", "clip", text || ""); d.title = "Click to expand"; d.addEventListener("click", function () { d.classList.toggle("open"); }); return d; }
  // readable text: HubLinks.rich splits it into a headline / bullets and marks bold runs; text goes on the page via textContent only
  function segsTo(p, list) { list.forEach(function (x) { p.appendChild(x.u ? aOut(x.u, x.t) : x.b ? el("strong", x.k ? "k-" + x.k : null, x.t) : document.createTextNode(x.t)); }); return p; }
  function rich(text, o) {
    var w = el("div", "rt" + (o && o.cls ? " " + o.cls : ""));
    HL.rich(text, o).forEach(function (b) {
      if (b.type === "ul") { var ul = el("ul"); b.items.forEach(function (x) { ul.appendChild(segsTo(el("li"), x)); }); w.appendChild(ul); }
      else w.appendChild(segsTo(el(b.type === "h" ? "div" : "p", b.type === "h" ? "rt-h" : null), b.segs));
    });
    return w;
  }
  // an agent's answer, formatted (HubLinks.answer): bold first line, paragraphs, bullets, numbered steps
  function answerEl(text, cls) {
    var w = el("div", "rt an" + (cls ? " " + cls : ""));
    HL.answer(text).forEach(function (b) {
      if (b.items) { var l = el(b.type); b.items.forEach(function (x) { l.appendChild(segsTo(el("li"), x)); }); w.appendChild(l); }
      else w.appendChild(segsTo(el(b.type === "h" ? "div" : "p", b.type === "h" ? "an-h" : null), b.segs));
    });
    return w;
  }
  function agentNote(text) { return add(el("div", "note an-box"), el("div", "an-by", "Agent"), answerEl(text)); }
  var CALM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function countUp(node, n, fmt) {
    fmt = fmt || n0; if (CALM || !isFinite(n) || !window.requestAnimationFrame) { node.textContent = fmt(n); return; }
    var t0 = null, dur = 750; node.textContent = fmt(0);
    function step(ts) { if (t0 === null) t0 = ts; var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3); node.textContent = fmt(n * e); if (k < 1) requestAnimationFrame(step); else node.textContent = fmt(n); }
    requestAnimationFrame(step);
  }
  function dot(level, title) { var d = el("span", "sdot " + level); d.setAttribute("aria-hidden", "true"); if (title) d.title = title; return d; }
  // Finance confidence badge (High green / Med amber / Low red); nothing when the row has no rating
  function confEl(item) { var b = HL.confBadge(item); if (!b) return ""; var s = el("span", b.cls, b.label); s.title = b.title; return s; }
  // All / High / Med / Low chip row; the choice lives in the hash (#conf=low) so it survives a re-draw
  function confBar(host, items, cur) {
    clear(host); host.hidden = false; var w = el("div", "confbar"); w.setAttribute("role", "group"); w.setAttribute("aria-label", "Filter by confidence");
    w.appendChild(el("span", "cl", "Confidence"));
    HL.confChips(items, cur).forEach(function (c) {
      var b = btn("chip cf" + (c.key ? " cf-" + c.key : ""), "", function () { var p = merge(H, { conf: c.key }); if (!c.key) delete p.conf; setHash(p); });
      if (c.key) b.appendChild(el("i")); add(b, c.label, el("span", "n", String(c.n))); b.setAttribute("aria-pressed", String(c.on)); w.appendChild(b);
    });
    host.appendChild(w); return w;
  }

  // ---------- formatting ----------
  function ymdET(d) { return (d instanceof Date ? d : new Date(d)).toLocaleDateString("en-CA", { timeZone: TZ }); }
  function today() { return ymdET(new Date()); }
  function addDays(ymd, n) { var d = new Date(ymd + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function fmtD(iso, time) {
    if (!iso) return "";
    var d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso + "T12:00:00Z" : iso);
    if (isNaN(d)) return String(iso);
    var o = { timeZone: /^\d{4}-\d{2}-\d{2}$/.test(iso) ? "UTC" : TZ, month: "short", day: "numeric" };
    if (time) { o.hour = "numeric"; o.minute = "2-digit"; }
    return d.toLocaleString("en-US", o);
  }
  function n0(v) { return v === null || v === undefined || v === "" || isNaN(v) ? "—" : Math.round(Number(v)).toLocaleString("en-US"); }
  function money(v) { return v === null || v === undefined || isNaN(v) ? "—" : "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function pct(a, b) { return b ? (100 * a / b).toFixed(1) + "%" : "—"; }
  function delta(cur, prev) {
    if (prev === null || prev === undefined || !isFinite(prev) || prev === 0 || cur === null) return null;
    var p = (cur - prev) / prev * 100; var s = el("span", p >= 0 ? "up" : "dn", (p >= 0 ? "▲" : "▼") + Math.abs(p).toFixed(0) + "%");
    s.title = "vs prior 7 days"; return s;
  }
  function isStale(asOf, hours) { if (!asOf) return true; var t = new Date(asOf).getTime(); return isNaN(t) || Date.now() - t > (hours || 36) * 3600e3; }

  // ---------- API ----------
  function getJSON(url) { return fetch(url, { credentials: "same-origin", headers: { Accept: "application/json" } }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }); }
  function post(path, body, keep) {
    return fetch(path, { method: "POST", credentials: "same-origin", keepalive: !!keep, headers: { "Content-Type": "application/json", "X-MFA-Hub": "1" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || "HTTP " + r.status); return j; }); });
  }
  function status(t, err) { var s = $("hubStatus"); if (s) { s.textContent = t || ""; s.className = "hub-status" + (err ? " err" : ""); } }

  // ---------- "Do it": Zain clicks, Claude starts on that item (POST /api/hub/run) ----------
  var RUNS = {}, RUNBTN = [];
  function who(o) { return /^zain$/i.test(o || "") ? "You" : o || ""; }
  // One item = the action line, the button, the whole conversation (every answer with its time) and a reply box (Zain 2026-12-29).
  var TALK = {};
  function talkOf(ref) {
    var list = (TALK[ref] || []).slice(), seen = {};
    list.forEach(function (m) { if (m.cid) seen[m.cid] = 1; });
    (COMMENTS[ref] || []).forEach(function (c) { if (!seen[c.id] && !/^\[status → \w+\] set by Zain/.test(c.body)) { list.push({ who: "You", at: c.created_at, text: c.body, status: c.status, cid: c.id }); if (c.agent_note && !/^Answered under request #\d+/.test(c.agent_note)) list.push({ who: "Claude", at: c.created_at, text: c.agent_note, status: "done" }); } });
    return list.sort(function (x, y) { return x.at < y.at ? -1 : x.at > y.at ? 1 : 0; });
  }
  function talkMsg(m) {
    var you = m.who === "You", w = el("div", "tk-m" + (you ? " tk-you" : "")), hd = el("div", "tk-h");
    add(hd, el("b", null, m.who), el("span", "tk-t", fmtD(m.at, true)), you ? mpill(m.status) : el("span", "pill " + (m.status === "done" ? "g-done" : "g-ours"), m.status === "done" ? "Answered" : "Needs you"));
    return add(w, hd, you ? lt("div", "tk-b", m.text) : answerEl(m.text));
  }
  function actionCell(ref, owner, action) {
    var w = el("div", "do"), mine = /^zain$/i.test(owner || ""), st = el("div", "do-s"), talk = el("div", "tk"), b = el("button", "btn-s" + (mine ? " line" : ""), ""), all = false, acts = el("div", "do-a"), closed = false; b.type = "button";
    // once there is an answer, the main button finishes the item; asking again is a quiet link (Zain 2026-12-29: "if this is already done then why does it say do it again?")
    var fin = btn("btn-s gold", "", function () { setDone(true); }), un = btn("tk-more", "Undo", function () { setDone(false); }), dm = el("span", "tk-s");
    function setDone(on) {
      fin.disabled = un.disabled = true; dm.className = "tk-s muted"; dm.textContent = "Saving…";
      post("/api/hub/status", { type: "deadline", id: ref.replace(/^deadline:/, ""), status: on ? "done" : "open" }).then(function () { closed = on; dm.textContent = ""; draw(); })
        .catch(function (e) { dm.className = "tk-s err-msg"; dm.textContent = "Not saved (" + e.message + ")"; }).then(function () { fin.disabled = un.disabled = false; });
    }
    if (action) add(w, add(el("p", "do-t"), el("b", null, (mine ? "You" : "Claude") + ": "), action));
    function draw() {
      var r = RUNS[ref], busy = r && (r.status === "new" || r.status === "in_progress"), list = talkOf(ref); clear(st); clear(talk);
      b.disabled = !!busy; var ans = r && !busy; b.textContent = busy ? (r.status === "new" ? "Asked" : "Working…") : ans ? "Check again" : mine ? "Set it up for me" : "Do it";
      b.className = ans ? "tk-more" : "btn-s" + (mine ? " line" : ""); b.title = ans ? "Optional. Claude looks again and adds a fresh answer." : "";
      clear(acts); fin.textContent = mine || (ans && r.status === "seen") ? "I did this" : "Close this item"; fin.title = "Takes it off your list. You can undo it.";
      if (closed) add(acts, el("span", "pill g-done", "Finished"), un, dm); else if (ans || mine) add(acts, fin, b, dm); else add(acts, b);
      w.classList.toggle("is-closed", closed);
      if (r && r.note && !list.some(function (m) { return m.who === "Claude" && m.text === r.note; })) list.push({ who: "Claude", at: r.done_at || r.at, text: r.note, status: r.status });
      if (busy) st.appendChild(el("span", "do-n", r.waits ? "Starts when you press Run now on the runner, or at the next hub check." : r.status === "new" ? "Claude is starting on this." : "Claude is working on this. The answer shows here."));
      var from = all ? 0 : lastTurn(list), hid = from;
      if (hid > 0 || all) { if (all ? lastTurn(list) > 0 : true) talk.appendChild(btn("tk-more", all ? "Hide earlier messages" : "Show " + hid + " earlier message" + (hid === 1 ? "" : "s"), function () { all = !all; draw(); })); }
      list.slice(from).forEach(function (m) { talk.appendChild(talkMsg(m)); });
    }
    b.addEventListener("click", function () {
      b.disabled = true; b.textContent = "Asking…";
      post("/api/hub/run", { ref: ref }).then(function (j) { RUNS[ref] = { status: "new", at: new Date().toISOString(), waits: !j.started && !j.already }; draw(); if (window.hubSync) window.hubSync(20000); })
        .catch(function (e) { draw(); clear(st).appendChild(el("span", "do-n err", "Couldn't start (" + e.message + ").")); });
    });
    RUNBTN.push(draw); draw();
    return add(w, st, talk, acts, replyBox(ref, draw));
  }
  // show the last thing you said (if any) and everything after it; with no message from you, the newest answer
  function lastTurn(list) { for (var i = list.length - 1; i >= 0; i--) if (list[i].who === "You") return i; return Math.max(0, list.length - 1); }
  // type under any item: it is saved, and Claude starts on it right away (POST /api/hub/run with a reply)
  function replyBox(ref, redraw) {
    var f = el("div", "tk-f"), ta = el("textarea", "fld"), msg = el("span", "tk-s"); ta.rows = 1; ta.maxLength = 4000; ta.placeholder = "Reply or ask Claude"; ta.setAttribute("aria-label", "Reply on this item");
    ta.addEventListener("input", function () { ta.style.height = "auto"; ta.style.height = Math.min(220, ta.scrollHeight + 2) + "px"; });
    ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send.click(); } });
    var send = btn("btn-s", "Send", function () {
      var body = ta.value.trim(); if (!body) { msg.className = "tk-s err-msg"; msg.textContent = "Write something first."; ta.focus(); return; }
      send.disabled = true; msg.className = "tk-s muted"; msg.textContent = "Sending…";
      post("/api/hub/run", { ref: ref, reply: body }).then(function (j) {
        (TALK[ref] = TALK[ref] || []).push({ who: "You", at: j.at || new Date().toISOString(), text: body, status: "new", cid: j.comment_id });
        RUNS[ref] = { status: "new", at: new Date().toISOString(), waits: !j.started }; ta.value = ""; ta.style.height = "auto"; msg.className = "tk-s ok-msg"; msg.textContent = "Sent ✓"; redraw(); if (window.hubSync) window.hubSync(20000);
      }).catch(function (e) { msg.className = "tk-s err-msg"; msg.textContent = "Not sent (" + e.message + ")"; }).then(function () { send.disabled = false; });
    });
    return add(f, ta, send, msg);
  }

  // ---------- comments / inline reply ----------
  var COMMENTS = {};
  function indexComments(list) { COMMENTS = {}; (list || []).forEach(function (c) { (COMMENTS[c.item_ref] = COMMENTS[c.item_ref] || []).push(c); }); }
  function lastNote(ref) { var l = COMMENTS[ref] || []; for (var i = 0; i < l.length; i++) if (l[i].agent_note) return l[i].agent_note; return null; }
  function commentBox(ref, kind, ph) {
    var box = el("div", "cbox"), ul = el("ul");
    (COMMENTS[ref] || []).slice().reverse().forEach(function (c) {
      var li = el("li"); add(li, mpill(c.status), " " + fmtD(c.created_at, true) + " · " + c.body);
      if (c.agent_note) add(li, agentNote(c.agent_note)); ul.appendChild(li);
    });
    var ta = el("textarea", "fld"); ta.maxLength = 4000; ta.rows = 2; ta.placeholder = ph || (kind === "question" ? "Ask Finance a question or leave a comment" : "Comment or instruction for the agents"); ta.setAttribute("aria-label", "Comment");
    if (PAGE === "board") { ta.placeholder += " (Enter sends, Shift+Enter new line)"; ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send.click(); } }); }
    var msg = el("span", ""), send = btn("btn-s", "Send", function () {
      var body = ta.value.trim(); if (!body) { msg.className = "err-msg"; msg.textContent = "Write something first."; return; }
      send.disabled = true; msg.className = "muted"; msg.textContent = "Sending…";
      post("/api/hub/comment", { page: PAGE, item_ref: ref, body: body, kind: kind || "comment" }).then(function (j) {
        (COMMENTS[ref] = COMMENTS[ref] || []).unshift(j.comment); var li = el("li"); add(li, mpill("new"), " just now · " + body); ul.appendChild(li);
        ta.value = ""; msg.className = "ok-msg"; msg.textContent = "Sent ✓";
      }).catch(function (e) { msg.className = "err-msg"; msg.textContent = "Not sent (" + e.message + ")"; }).then(function () { send.disabled = false; });
    });
    add(box, ul.childNodes.length ? ul : null, ta, add(el("div", "row-acts"), send, msg));
    return box;
  }
  function replyCell(ref, colspan, o) {
    o = o || {};
    var n = (COMMENTS[ref] || []).length, td = el("td", "nw"), note = lastNote(ref), lab = o.label || "Reply";
    var b = btn("reply", n ? lab + " (" + n + ")" : lab);
    b.addEventListener("click", function () {
      var tr = td.parentNode, nx = tr.nextSibling;
      if (nx && nx.classList && nx.classList.contains("subrow")) { nx.parentNode.removeChild(nx); return; }
      var sub = el("tr", "subrow"), c = el("td"); c.colSpan = colspan; c.appendChild(commentBox(ref, o.kind)); sub.appendChild(c); tr.parentNode.insertBefore(sub, tr.nextSibling);
    });
    add(td, b);
    if (note) { if (o.marker) td.appendChild(el("span", "pill new", "💬 reply")); td.appendChild(agentNote(note)); }
    return td;
  }
  // card layout: the reply box opens inside the card, right under the item
  function cardReply(ref, card, o) {
    o = o || {};
    var n = (COMMENTS[ref] || []).length, note = lastNote(ref), lab = o.label || "Reply", foot = el("div", "card-foot"), slot = null;
    var b = btn("btn-s line reply-b", n ? lab + " (" + n + ")" : lab, function () {
      if (slot) { card.removeChild(slot); slot = null; b.setAttribute("aria-expanded", "false"); return; }
      slot = el("div", "card-reply"); slot.appendChild(commentBox(ref, o.kind)); card.appendChild(slot); b.setAttribute("aria-expanded", "true");
      var ta = slot.querySelector("textarea"); if (ta) ta.focus();
    });
    b.setAttribute("aria-expanded", "false"); foot.appendChild(b);
    if (note) { if (o.marker) foot.appendChild(el("span", "pill new", "💬 reply")); foot.appendChild(agentNote(note)); }
    return foot;
  }
  // long text: show ~4 lines, then a More / Less toggle (the button only appears when the text is cut)
  function more(node, cls) {
    var w = el("div", "more" + (cls ? " " + cls : "")), c = el("div", "more-c");
    var b = btn("more-b", "More", function () {
      var o = w.classList.toggle("open"); b.textContent = o ? "Less" : "More"; b.setAttribute("aria-expanded", String(o));
      c.style.maxHeight = o ? c.scrollHeight + "px" : ""; // CSS transitions max-height for a smooth open/close
    });
    b.hidden = true; b.setAttribute("aria-expanded", "false"); c.appendChild(node); add(w, c, b); return w;
  }
  function fitMore(root) {
    [].forEach.call((root || document).querySelectorAll(".more"), function (w) { if (w.classList.contains("open")) return; var c = w.firstChild, cut = c.scrollHeight > c.clientHeight + 2; w.lastChild.hidden = !cut; w.classList.toggle("cut", cut); });
  }
  var fitT = null; window.addEventListener("resize", function () { clearTimeout(fitT); fitT = setTimeout(function () { fitMore(); }, 150); });

  // ---------- toasts (Board: 5 s to undo before an answer is sent) ----------
  var PENDING = [];
  window.addEventListener("pagehide", function () { PENDING.slice().forEach(function (f) { f(true); }); });
  function toastHost() { var h = $("toasts"); if (!h) { h = el("div", "toasts"); h.id = "toasts"; h.setAttribute("role", "status"); h.setAttribute("aria-live", "polite"); document.body.appendChild(h); } return h; }
  // o: {secs, onGo(keep), onUndo, ok}. With onGo it counts down with an Undo button, then runs onGo.
  function toast(text, o) {
    o = o || {}; var t = el("div", "toast" + (o.ok ? " ok" : "")), left = o.secs || 3, u = null, timer, fired = false;
    t.appendChild(el("span", "toast-m", text));
    function close() { clearInterval(timer); t.classList.add("bye"); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 260); }
    function go(keep) { if (fired) return; fired = true; PENDING.splice(PENDING.indexOf(go), 1); close(); o.onGo(keep); }
    if (o.onGo) {
      u = btn("btn-s gold", "Undo (" + left + ")", function () { if (fired) return; fired = true; PENDING.splice(PENDING.indexOf(go), 1); close(); if (o.onUndo) o.onUndo(); });
      var bar = el("i", "toast-bar"); bar.style.animationDuration = left + "s"; add(t, u, bar); PENDING.push(go);
    }
    timer = setInterval(function () { left--; if (u) u.textContent = "Undo (" + left + ")"; if (left <= 0) { if (o.onGo) go(false); else close(); } }, 1000);
    toastHost().appendChild(t); if (u) u.focus({ preventScroll: true });
    return t;
  }
  function cardOut(card) {
    if (!card || !card.parentNode) return;
    var list = card.parentNode; card.style.height = card.offsetHeight + "px"; void card.offsetHeight; card.classList.add("out");
    setTimeout(function () {
      if (card.parentNode) card.parentNode.removeChild(card);
      if (!list.querySelector(".card")) list.appendChild(el("div", "empty done-all", "All caught up. Nothing else is waiting on you here."));
    }, CALM ? 0 : 420);
  }

  // ---------- one-click answers (chips + typed answer + 10 s undo) ----------
  // o.quick (Board): big chips, default chips by type when the agent gave none, a text box where Enter sends,
  // and a 5 s undo toast BEFORE the answer is posted; then the card slides away.
  function answerCell(kind, item, o) {
    o = o || {}; var box = el("div", "ans" + (o.quick ? " quick" : ""));
    function render() {
      clear(box);
      var ap = kind === "finance" ? HL.autoPosted(item) : null;
      box.classList.toggle("ap", !!ap);
      if (ap) { // Finance posted it on its own (High): muted note + one "Undo?" chip that sends "Undo auto-post"
        var apl = el("div", "ap-l", ap.label + (ap.undone ? " \u00b7 undo asked" : "")); apl.title = "Finance posted this in QuickBooks on its own (High confidence)"; box.appendChild(apl);
        if (!ap.undone) { var uc = el("div", "chips"), ub = btn("chip ghost ap-undo", "Undo?", function () { submit(ap.undo); }); ub.title = "Sends \u201c" + ap.undo + "\u201d to Finance"; uc.appendChild(ub); box.appendChild(uc); }
        else { add(box, add(el("div"), mpill(item.status))); if (item.answered_at) box.appendChild(el("div", "muted", "Answered " + fmtD(item.answered_at, true))); }
        if (item.agent_note) box.appendChild(agentNote(item.agent_note));
        return;
      }
      if (item.status === "open") {
        var chips = el("div", "chips"), own = el("div", "own"), inp = el(o.quick ? "textarea" : "input");
        if (o.quick) { inp.rows = 1; inp.className = "fld"; } else inp.type = "text";
        inp.maxLength = 2000; inp.placeholder = o.quick ? "Or type your own answer (Enter sends, Shift+Enter new line)" : "Your answer…"; inp.setAttribute("aria-label", "Your answer");
        (o.quick ? HL.suggestionsFor(item.title || item.question, item.suggestions) : (item.suggestions || [])).forEach(function (s) {
          var fill = /_{3}/.test(s);
          var cb = btn("chip" + (fill ? " fill" : ""), fill ? s.replace(/\s*_{3,}\s*/, "…") : s, function () {
            if (fill) { inp.value = s.replace(/\s*_{3,}\s*/, " ").trimEnd() + " "; inp.focus(); return; }
            submit(s);
          }); cb.title = s; chips.appendChild(cb);
        });
        var go = btn("btn-s gold", "Send", function () { var v = inp.value.trim(); if (v) submit(v); else inp.focus(); });
        inp.addEventListener("keydown", function (e) { if (e.key === "Enter" && !(o.quick && e.shiftKey) && !e.isComposing) { e.preventDefault(); go.click(); } });
        add(own, inp, go); add(box, chips.childNodes.length ? chips : null, own);
      } else {
        add(box, add(el("div"), mpill(item.status), " ", el("b", null, item.answer || item.zain_answer || "")));
        if (item.answered_at) box.appendChild(el("div", "muted", "Answered " + fmtD(item.answered_at, true)));
        if (item.agent_note) box.appendChild(agentNote(item.agent_note));
      }
    }
    function lock(on) { Array.prototype.forEach.call(box.querySelectorAll("button,input,textarea"), function (x) { x.disabled = on; }); }
    function submit(answer) {
      if (o.quick) return queue(answer);
      lock(true);
      post("/api/hub/answer", { kind: kind, id: item.id, answer: answer }).then(function (j) {
        item.status = j.item.status; item.answer = item.zain_answer = j.item.answer; item.answered_at = j.item.answered_at; item.agent_note = null;
        clear(box); var left = 10, msg = el("span", "ok-msg", "Sent ✓ " + answer), u = btn("btn-s line", "Undo (10)");
        var t = setInterval(function () { left--; u.textContent = "Undo (" + left + ")"; if (left <= 0) { clearInterval(t); render(); } }, 1000);
        u.addEventListener("click", function () {
          clearInterval(t); u.disabled = true;
          post("/api/hub/answer", { kind: kind, id: item.id, undo: true }).then(function () { item.status = "open"; item.answer = item.zain_answer = null; render(); })
            .catch(function (e) { render(); box.appendChild(el("div", "err-msg", "Undo failed: " + e.message)); });
        });
        add(box, msg, add(el("div", "row-acts"), u));
      }).catch(function (e) { render(); box.appendChild(el("div", "err-msg", "Not sent (" + e.message + ")")); });
    }
    function queue(answer) {
      lock(true); var card = box.closest ? box.closest(".card") : null; if (card) card.classList.add("sending");
      toast("Sending \u201c" + answer + "\u201d", { secs: 5,
        onUndo: function () { if (card) card.classList.remove("sending"); lock(false); },
        onGo: function (keep) {
          post("/api/hub/answer", { kind: kind, id: item.id, answer: answer }, keep).then(function (j) {
            item.status = j.item.status; item.answer = item.zain_answer = j.item.answer; item.answered_at = j.item.answered_at; item.agent_note = null;
            toast("Sent \u2713 " + answer, { secs: 3, ok: true }); if (card) cardOut(card); else render();
          }).catch(function (e) { if (card) card.classList.remove("sending"); render(); box.appendChild(el("div", "err-msg", "Not sent (" + e.message + ")")); });
        } });
    }
    render();
    return box;
  }

  // ---------- sortable, filterable table ----------
  // cfg: {cols:[{k,l,num,cls,get(r),cell(r)}], rows, ref(r), selects:[{k,l,get}], search:true, sort:{k,dir}, short, empty, total(rows)->[cells]}
  function table(host, cfg) {
    clear(host);
    var st = { k: (cfg.sort || {}).k, dir: (cfg.sort || {}).dir || "desc", q: "", sel: {} }, firstDraw = true;
    var tb = el("div", "tb"), wrap = el("div", cfg.cards ? "cw" : "tw" + (cfg.short ? " short" : "")), cnt = el("span", "cnt");
    if (cfg.search !== false) {
      var s = el("input"); s.type = "search"; s.placeholder = "Filter…"; s.setAttribute("aria-label", "Filter rows");
      s.addEventListener("input", function () { st.q = s.value.trim().toLowerCase(); draw(); }); tb.appendChild(s);
    }
    (cfg.selects || []).forEach(function (f) {
      var vals = {}; cfg.rows.forEach(function (r) { var v = f.get ? f.get(r) : r[f.k]; if (v !== null && v !== undefined && v !== "") vals[v] = 1; });
      if (f.value && f.match) vals[f.value] = 1;
      var sel = el("select"); sel.setAttribute("aria-label", f.l); sel.appendChild(new Option(f.l + ": all", ""));
      Object.keys(vals).sort().forEach(function (v) { sel.appendChild(new Option((f.labels && f.labels[v]) || v, v)); });
      if (f.value) { sel.value = f.value; st.sel[f.l] = f.value; }
      sel.addEventListener("change", function () { st.sel[f.l] = sel.value; draw(); }); tb.appendChild(sel);
    });
    if (cfg.cards) { // cards have no column headers, so sorting moves into the toolbar
      var ss = el("select"); ss.setAttribute("aria-label", "Sort by");
      cfg.cols.forEach(function (c) { if (c.sortable !== false) ss.appendChild(new Option("Sort: " + (c.sortLabel || c.l), c.k)); });
      if (st.k) ss.value = st.k;
      var dirB = btn("btn-s line", "", function () { st.dir = st.dir === "asc" ? "desc" : "asc"; draw(); });
      ss.addEventListener("change", function () { var c = cfg.cols.filter(function (x) { return x.k === ss.value; })[0]; st.k = ss.value; st.dir = c && c.num ? "desc" : "asc"; draw(); });
      add(tb, ss, dirB);
    }
    add(tb, cnt); add(host, tb, wrap);
    var colspan = cfg.cols.length + (cfg.ref ? 1 : 0);
    function val(c, r) { return c.get ? c.get(r) : r[c.k]; }
    function draw() {
      var rows = cfg.rows.filter(function (r) {
        for (var i = 0; i < (cfg.selects || []).length; i++) { var f = cfg.selects[i], want = st.sel[f.l]; if (want && !(typeof f.match === "function" ? f.match(r, want) : String(f.get ? f.get(r) : r[f.k]) === want)) return false; }
        if (!st.q) return true;
        return cfg.cols.some(function (c) { var v = val(c, r); return v !== null && v !== undefined && String(v).toLowerCase().indexOf(st.q) >= 0; });
      });
      if (st.k) {
        var c = cfg.cols.filter(function (x) { return x.k === st.k; })[0];
        rows.sort(function (a, b) {
          var x = val(c, a), y = val(c, b), nx = x === null || x === undefined || x === "", ny = y === null || y === undefined || y === "";
          if (nx || ny) return nx === ny ? 0 : nx ? 1 : -1;
          var r = (typeof x === "number" && typeof y === "number") ? x - y : String(x).localeCompare(String(y));
          return st.dir === "asc" ? r : -r;
        });
      }
      cnt.textContent = rows.length + " of " + cfg.rows.length;
      if (cfg.cards) { dirB.textContent = st.dir === "asc" ? "▲" : "▼"; dirB.title = st.dir === "asc" ? "Ascending (click to flip)" : "Descending (click to flip)"; dirB.setAttribute("aria-label", dirB.title); drawCards(rows); return; }
      var t = el("table", "dt"), th = el("thead"), hr = el("tr");
      cfg.cols.forEach(function (c) {
        var h = el("th", c.num ? "n" : "", c.l); if (st.k === c.k) h.setAttribute("data-dir", st.dir);
        h.addEventListener("click", function () { if (st.k === c.k) st.dir = st.dir === "asc" ? "desc" : "asc"; else { st.k = c.k; st.dir = c.num ? "desc" : "asc"; } draw(); });
        hr.appendChild(h);
      });
      if (cfg.ref) hr.appendChild(el("th", "", (cfg.reply && cfg.reply.head) || "Reply"));
      add(th, hr); var bd = el("tbody");
      rows.forEach(function (r) {
        var tr = el("tr");
        cfg.cols.forEach(function (c) {
          var td = el("td", (c.num ? "n " : "") + (c.cls || "")), v = c.cell ? c.cell(r) : val(c, r);
          if (v instanceof Node) td.appendChild(v); else td.textContent = v === null || v === undefined ? "" : (c.num && typeof v === "number" ? n0(v) : String(v));
          td.setAttribute("data-l", c.l); tr.appendChild(td);
        });
        if (cfg.ref) tr.appendChild(replyCell(cfg.ref(r), colspan, cfg.reply ? { label: cfg.reply.label, kind: cfg.reply.kind, marker: cfg.reply.marker && cfg.reply.marker(r) } : null));
        bd.appendChild(tr);
      });
      if (cfg.total && rows.length) { var tt = el("tr", "total"); cfg.total(rows).forEach(function (x, i) { var td = el("td", cfg.cols[i] && cfg.cols[i].num ? "n" : "", x); tt.appendChild(td); }); if (cfg.ref) tt.appendChild(el("td")); bd.appendChild(tt); }
      add(t, th, bd); clear(wrap).appendChild(t);
      if (!rows.length) wrap.appendChild(el("div", "empty", cfg.empty || "Nothing here yet."));
    }
    // card layout (cfg.cards): one card per row. Column c.card = "head" | "meta" | "body" | "act" | false
    // (default: w/ww columns are body text, the rest are short meta). Reply sits at the bottom of each card.
    function role(c) { return c.card !== undefined ? c.card : /\bww?\b/.test(c.cls || "") ? "body" : "meta"; }
    function filled(v) { return v instanceof Node ? (v.textContent.trim() !== "" || !!(v.querySelector && v.querySelector("input,button,a"))) : v !== ""; }
    function drawCards(rows) {
      var list = el("div", "cards" + (firstDraw && !CALM ? " anim" : "")); firstDraw = false;
      rows.forEach(function (r) {
        if (cfg.render) { // page draws its own card (Leads); filters and sorting still come from cols
          var own = add(el("article", "card"), cfg.render(r)); if (cfg.ref) own.appendChild(cardReply(cfg.ref(r), own, cfg.reply ? { label: cfg.reply.label, kind: cfg.reply.kind } : null));
          own.style.setProperty("--i", Math.min(list.childNodes.length, 10)); list.appendChild(own); return;
        }
        var card = el("article", "card"), meta = el("div", "card-meta"), body = el("div", "card-body"), act = el("div", "card-act"), head = null;
        cfg.cols.forEach(function (c) {
          var ro = role(c); if (!ro) return;
          var v = c.cell ? c.cell(r) : val(c, r);
          if (!(v instanceof Node)) v = v === null || v === undefined ? "" : (c.num && typeof v === "number" ? n0(v) : String(v));
          if (!filled(v)) return;
          var node = v instanceof Node ? v : el("div", null, v);
          if (ro === "head") head = more(node, "card-head");
          else if (ro === "meta") { var mi = el("span", "mi"); add(mi, el("span", "ml", c.l), node); meta.appendChild(mi); }
          else if (ro === "body") { var f = el("div", "cf"); add(f, el("div", "ml", c.l), more(node)); body.appendChild(f); }
          else if (ro === "act") act.appendChild(node);
        });
        add(card, head, meta.childNodes.length ? meta : null, body.childNodes.length ? body : null, act.childNodes.length ? act : null);
        if (cfg.ref) card.appendChild(cardReply(cfg.ref(r), card, cfg.reply ? { label: cfg.reply.label, kind: cfg.reply.kind, marker: cfg.reply.marker && cfg.reply.marker(r) } : null));
        if (cfg.level) { var lv = cfg.level(r); if (lv) card.classList.add("lv-" + lv); }
        card.style.setProperty("--i", Math.min(list.childNodes.length, 10)); list.appendChild(card);
      });
      clear(wrap).appendChild(list);
      if (!rows.length) wrap.appendChild(el("div", "empty", cfg.empty || "Nothing here yet."));
      fitMore(list);
    }
    draw();
  }

  // ---------- charts (hand-made SVG) ----------
  function hbars(host, data, o) {
    o = o || {}; clear(host);
    if (!data.length) { host.appendChild(el("div", "empty", o.empty || "No data yet.")); return; }
    var W = 560, lw = o.labelW || 150, rh = 20, H = data.length * rh + 6, max = Math.max.apply(null, data.map(function (d) { return d.value || 0; })) || 1;
    var s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "ch", role: "img", "aria-label": o.title || "bar chart" });
    data.forEach(function (d, i) {
      var y = i * rh + 3, w = Math.max(1, (W - lw - 70) * (d.value || 0) / max);
      var lab = svg("text", { x: lw - 6, y: y + 13, "text-anchor": "end" }); lab.textContent = d.label.length > 24 ? d.label.slice(0, 23) + "…" : d.label;
      var r = svg("rect", { x: lw, y: y + 2, width: w, height: rh - 6, rx: 2, fill: d.color || o.color || "#10233F" });
      var tt = svg("title", {}); tt.textContent = d.label + ": " + (d.fmt || n0)(d.value); r.appendChild(tt);
      var v = svg("text", { x: lw + w + 5, y: y + 13, class: "v" }); v.textContent = (d.fmt || o.fmt || n0)(d.value);
      if (d.href) { var a = svg("a", { href: d.href, class: "lnk" }); add(a, svg("rect", { x: 0, y: y, width: W, height: rh, fill: "transparent" }), lab, r, v); s.appendChild(a); } else add(s, lab, r, v);
    });
    host.appendChild(s); if (o.foot) host.appendChild(el("div", "foot muted", o.foot));
  }
  function pairBars(host, data, names, fmts, na) {
    clear(host);
    if (na) { host.appendChild(el("div", "empty", na)); return; }
    if (!data.length) { host.appendChild(el("div", "empty", "No paid data in this range.")); return; }
    var lg = el("div", "legend"); [0, 1].forEach(function (i) { var it = el("span"), sw = el("i"); sw.style.background = i ? "#B08D3F" : "#10233F"; add(it, sw, names[i]); lg.appendChild(it); });
    var W = 560, lw = 110, gh = 34, H = data.length * gh + 4, ma = Math.max.apply(null, data.map(function (d) { return d.a || 0; })) || 1, mb = Math.max.apply(null, data.map(function (d) { return d.b || 0; })) || 1;
    var s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "ch", role: "img", "aria-label": names.join(" vs ") });
    data.forEach(function (d, i) {
      var g = d.href ? svg("a", { href: d.href, class: "lnk" }) : s; if (g !== s) { s.appendChild(g); g.appendChild(svg("rect", { x: 0, y: i * gh + 2, width: W, height: gh - 2, fill: "transparent" })); }
      var y = i * gh + 3, lab = svg("text", { x: lw - 6, y: y + 18, "text-anchor": "end" }); lab.textContent = d.label; g.appendChild(lab);
      [[d.a, ma, "#10233F", fmts[0]], [d.b, mb, "#B08D3F", fmts[1]]].forEach(function (p, j) {
        var w = Math.max(1, (W - lw - 80) * (p[0] || 0) / p[1]), yy = y + j * 13 + 2;
        var r = svg("rect", { x: lw, y: yy, width: w, height: 11, rx: 2, fill: p[2] }), v = svg("text", { x: lw + w + 5, y: yy + 10, class: "v" });
        v.textContent = p[3](p[0]); add(g, r, v);
      });
    });
    add(host, lg, s);
  }
  // stacked columns: days [ymd], series [{name, color, vals:{ymd:value}}]
  function columns(host, days, series, o) {
    o = o || {}; clear(host);
    var totals = days.map(function (d) { return series.reduce(function (t, s) { return t + (s.vals[d] || 0); }, 0); });
    if (!totals.some(function (x) { return x > 0; })) { host.appendChild(el("div", "empty", o.empty || "No data in this window yet.")); return; }
    if (series.length > 1) { var lg = el("div", "legend"); series.forEach(function (s) { var it = el("span"), sw = el("i"); sw.style.background = s.color; add(it, sw, s.name); lg.appendChild(it); }); host.appendChild(lg); }
    var W = 560, H = o.h || 170, pl = 34, pb = 18, pt = 8, max = Math.max.apply(null, totals) || 1, cw = (W - pl - 4) / days.length;
    var s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "ch", role: "img", "aria-label": o.title || "column chart" });
    (max < 4 ? [0, 1] : [0, 0.5, 1]).forEach(function (f) {
      var y = pt + (H - pt - pb) * (1 - f); add(s, svg("line", { x1: pl, x2: W, y1: y, y2: y, stroke: "#e3e0d7" }));
      var t = svg("text", { x: pl - 4, y: y + 4, "text-anchor": "end" }); t.textContent = (o.fmt || n0)(max * f); s.appendChild(t);
    });
    days.forEach(function (d, i) {
      var x = pl + i * cw + cw * 0.15, w = cw * 0.7, y0 = H - pb;
      series.forEach(function (se) {
        var v = se.vals[d] || 0; if (!v) return; var h = (H - pt - pb) * v / max; y0 -= h;
        var r = svg("rect", { x: x, y: y0, width: w, height: h, fill: se.color }), tt = svg("title", {}); tt.textContent = fmtD(d) + " · " + se.name + ": " + (o.fmt || n0)(v); r.appendChild(tt);
        var hr = o.href && o.href(d, se.name); if (hr) { var a = svg("a", { href: hr, class: "lnk" }); a.appendChild(r); s.appendChild(a); } else s.appendChild(r);
      });
      if (days.length <= 16 || i % 2 === 0) { var lab = svg("text", { x: x + w / 2, y: H - 5, "text-anchor": "middle" }); lab.textContent = d.slice(5).replace("-", "/"); s.appendChild(lab); }
    });
    host.appendChild(s);
  }
  function spark(vals) {
    var W = 120, H = 18, max = Math.max.apply(null, vals.concat([1])), n = vals.length, s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "spark", "aria-hidden": "true", preserveAspectRatio: "none" });
    var pts = vals.map(function (v, i) { return (n > 1 ? i * W / (n - 1) : 0).toFixed(1) + "," + (H - 2 - (H - 4) * v / max).toFixed(1); }).join(" ");
    add(s, svg("polyline", { points: pts, fill: "none", stroke: "#B08D3F", "stroke-width": 1.5 })); return s;
  }
  function lastDays(n, end) { var e = end || today(), out = []; for (var i = n - 1; i >= 0; i--) out.push(addDays(e, -i)); return out; }

  // ---------- ranges: Today / 7d / 30d (in the URL hash, default 7d) ----------
  function adsModel(rows, n) { return HL.adsModel(rows || [], n || RN(), today()); }
  function RK() { return HL.rangeKey(H.range); }
  function RN() { return HL.RANGE[RK()]; }
  function RL() { return RK() === "today" ? "today" : RK(); }
  function WIN() { return HL.win(today(), RN()); }
  function SPAN() { return RN() === 30 ? 30 : 7; } // daily charts: at least 7 bars
  function inWin(ymd, w) { return !!ymd && ymd >= w.from && ymd <= w.to; }
  function inPrior(ymd, w) { return !!ymd && ymd >= w.pFrom && ymd <= w.pTo; }
  function NA(what) { return RL() + ": n/a until data builds" + (what ? " (" + what + ")" : ""); }
  function setTitle(id, text) { var n = $(id), s = n && n.closest(".pn"), h = s && s.querySelector(".pn-h h2"); if (h) h.textContent = text; }
  function setSub(id, node) { var s = $(id + "Sub"); if (s) { clear(s); add(s, node); } }
  // o.drop: hash keys a range change clears (calendar: from/to); o.all: offer "All"; o.note: what the range drives
  function rangeBar(o) {
    o = o || {}; var h = $("rbar"); if (!h) return; clear(h);
    var cur = o.all && H.range === "all" ? "all" : RK(), base = merge(H, {}); (o.drop || []).forEach(function (k) { delete base[k]; });
    h.appendChild(el("span", "rl", "Range"));
    [["today", "Today"], ["7d", "7 days"], ["30d", "30 days"]].concat(o.all ? [["all", "All"]] : []).forEach(function (x) {
      var a = hl(x[1], "#" + HL.qs(merge(base, { range: x[0] })), "chip" + (cur === x[0] ? " on" : "")); a.setAttribute("aria-current", String(cur === x[0])); h.appendChild(a);
    });
    if (cur !== "all") { var w = WIN(); h.appendChild(el("span", "muted", (w.n === 1 ? fmtD(w.to) : fmtD(w.from) + " – " + fmtD(w.to)) + " · ▲▼ vs the " + (w.n === 1 ? "day before" : "prior " + w.n + " days"))); }
    if (o.note) h.appendChild(el("span", "muted", "· " + o.note));
  }

  // ---------- KPI tile ----------
  function kpi(host, label, value, sub, o) {
    o = o || {}; var u = o.ext ? HL.safeUrl(o.ext.url) : null, k = el(o.href || u ? "a" : "div", "kpi" + (o.stale ? " stale" : "") + (o.bad ? " bad" : "") + (u && !o.href ? " x" : ""));
    if (o.href) k.href = o.href; else if (u) { k.href = u; k.target = "_blank"; k.rel = "noopener noreferrer"; }
    if (o.scrollTo) { k = el("button", k.className + " go"); k.type = "button"; k.addEventListener("click", function () { var t = $(o.scrollTo); openFold(o.scrollTo); if (t) t.scrollIntoView({ behavior: CALM ? "auto" : "smooth", block: "start" }); }); }
    if (o.dot) k.classList.add("lv-" + o.dot);
    var v = el("div", "v"), cu = null;
    if (o.count !== undefined && o.count !== null) { cu = el("span", "cu", (o.fmt || n0)(o.count)); add(v, cu, o.unit ? el("span", "unit", o.unit) : null); }
    else add(v, value instanceof Node ? value : String(value));
    if (o.delta) { v.appendChild(document.createTextNode(" ")); v.appendChild(o.delta); }
    var s = el("span", "s"); add(s, sub || ""); if (o.stale) s.appendChild(el("span", "stale-tag", o.asOf ? "as of " + fmtD(o.asOf) : "stale"));
    k.title = (o.title || label) + (o.asOf ? " · as of " + fmtD(o.asOf, true) : "") + (o.href ? " · click for the detail" : u ? " · opens " + o.ext.label : "");
    var lab = el("span", "l"); if (o.dot) lab.appendChild(dot(o.dot)); lab.appendChild(document.createTextNode(label));
    add(k, lab, v, s); if (o.spark) k.appendChild(spark(o.spark));
    if (o.ring) k.appendChild(ring(o.ring.value, o.ring.goal));
    if (o.anim) { k.classList.add("rise"); k.style.setProperty("--i", host.childNodes.length); }
    host.appendChild(k);
    if (cu && o.anim) countUp(cu, o.count, o.fmt);
  }
  // progress ring (e.g. blog posts this week vs the goal); animates from empty
  function ring(value, goal) {
    var r = 15, C = 2 * Math.PI * r, f = Math.max(0, Math.min(1, goal ? value / goal : 0));
    var s = svg("svg", { viewBox: "0 0 40 40", class: "ring" + (f >= 1 ? " full" : ""), role: "img", "aria-label": value + " of " + goal });
    var fg = svg("circle", { cx: 20, cy: 20, r: r, class: "ring-fg", "stroke-dasharray": C.toFixed(2), "stroke-dashoffset": CALM ? (C * (1 - f)).toFixed(2) : C.toFixed(2), transform: "rotate(-90 20 20)" });
    var t = svg("text", { x: 20, y: 24, "text-anchor": "middle", class: "ring-t" }); t.textContent = Math.round(f * 100) + "%";
    add(s, svg("circle", { cx: 20, cy: 20, r: r, class: "ring-bg" }), fg, t);
    if (!CALM) requestAnimationFrame(function () { requestAnimationFrame(function () { fg.setAttribute("stroke-dashoffset", (C * (1 - f)).toFixed(2)); }); });
    return s;
  }
  function fit(w) {
    function go() { if (window.innerWidth < 700) { w.style.maxHeight = ""; return; } var top = w.getBoundingClientRect().top + window.scrollY; w.style.maxHeight = Math.max(320, window.innerHeight - top - 12) + "px"; }
    go(); if (!fit.on) { fit.on = true; window.addEventListener("resize", function () { var c = $("cal"); if (c) fit(c); }); }
  }
  function kmap(list) { var m = {}; (list || []).forEach(function (k) { m[k.key] = k; }); return m; }

  // ---------- shared tables ----------
  function needsRows(d) {
    var rows = (d.needs || []).map(function (n) { return { kind: "need", id: n.id, src: n.source, agent: n.agent || "", title: n.title, detail: n.detail, item: n, ts: n.created_at, status: n.status }; });
    (d.financeOpen || d.finance || []).forEach(function (f) { rows.push({ kind: "finance", id: f.id, src: "finance", agent: "Finance", title: f.question, detail: f.suggested_answer ? "Suggested: " + f.suggested_answer : "", item: f, ts: f.created_at, status: f.status }); });
    return rows;
  }
  function finNeed(n) { return n.source === "finance" || n.agent === "Finance" || n.agent === "TaxSavings"; }
  // agent approvals | finance transaction questions | other finance questions (decisions/setup)
  function needGroups(d) {
    var rows = needsRows(d);
    return {
      agent: rows.filter(function (r) { return r.kind === "need" && !finNeed(r.item); }),
      txn: rows.filter(function (r) { return r.kind === "finance" && HL.financeKind(r.item) === "txn"; }).map(function (r) { return r.item; }),
      other: rows.filter(function (r) { return (r.kind === "need" && finNeed(r.item)) || (r.kind === "finance" && HL.financeKind(r.item) === "other"); })
    };
  }
  var GROUPS = [["agent", "Agent approvals"], ["txn", "Finance · transaction questions"], ["other", "Finance · other questions"]];
  function openCount(list) { return list.filter(function (r) { return r.status === "open"; }).length; }
  // Board cards: open first, then urgent, then the oldest
  // ... and within open: Low (or unrated) confidence before Med before High
  function needKey(r) { var t = new Date(r.ts).getTime(); return (r.status === "open" ? 0 : 8e13) + HL.confRank(r.item) * 1e13 + (HL.urgent(r.title, r.detail) ? 0 : 2e12) + (isNaN(t) ? 1.9e12 : t); }
  // status filter: finance rows read "auto-posted" when Finance posted them; "open" keeps the last 14 days of auto-posts in view
  function finStatusSel(rows, getItem, value) {
    var anyAp = rows.some(function (r) { var it = getItem(r); return !!HL.autoPosted(it); });
    return { l: "Status", k: "status", value: value, get: function (r) { return HL.finStatus(getItem(r)); }, match: function (r, w) { return HL.finStatusMatch(getItem(r), w); }, labels: anyAp ? { open: "open + auto-posts" } : null };
  }
  function needsTable(host, rows, o) {
    o = o || {}; var C = !!o.cards;
    table(host, {
      rows: rows, short: o.short, cards: C, sort: { k: "o", dir: "asc" },
      selects: [{ l: "Source", k: "src" }, finStatusSel(rows, function (r) { return r.kind === "finance" ? r.item : { status: r.status }; }, "open")],
      level: C ? function (r) { if (r.status !== "open") return "ok"; var a = HL.waitAge(r.ts); return (a && a.level === "bad") || HL.urgent(r.title, r.detail) ? "bad" : "warn"; } : null,
      cols: [
        { k: "o", l: "#", num: true, card: false, sortLabel: C ? "Urgent + oldest first" : "Open first", get: function (r) { return C ? needKey(r) : (r.status === "open" ? 0 : 1) * 1e7 + HL.confRank(r.item) * 1e6 + (r.kind === "finance" ? 1e5 : 0) + rows.indexOf(r); }, cell: function (r) { return String(rows.indexOf(r) + 1); } },
        { k: "src", l: "From", cls: "nw", cell: function (r) { var ref = r.item && r.item.ref, m = ref && /^agent:(.+)$/.exec(ref);
          return hl(r.agent || r.src, r.kind === "finance" ? HL.route("finance", { group: HL.financeKind(r.item), q: r.id }) : m ? HL.route("board", { agent: m[1] }) : r.agent ? HL.route("board", { agent: r.agent }) : ref ? HL.refHref("home", ref) : HL.route("board")); } },
        { k: "conf", l: "Confidence", cls: "nw", card: "meta", sortLabel: "Confidence (Low first)", get: function (r) { return String(HL.confRank(r.item)); }, cell: function (r) { return confEl(r.item); } },
        { k: "title", l: "Question / approval", cls: "w", card: "head", cell: function (r) {
          var w = el("div");
          add(w, rich(r.title, { head: true })); if (r.detail) w.appendChild(rich(r.detail, { cls: C ? "rt-d" : "rt-d muted" }));
          return add(w, linkRow((r.kind === "finance" ? "fin:" : "need:") + r.id, r.title + "\n" + (r.detail || ""))); } }
      ].concat(C ? [{ k: "ts", l: "Waiting", card: "meta", cell: function (r) {
          if (r.status !== "open" || (r.kind === "finance" && HL.autoPosted(r.item))) return mpill(r.kind === "finance" ? HL.finStatus(r.item).replace("-", "_") : r.status);
          var a = HL.waitAge(r.ts), x = el("span"); if (!a) return ""; var p = el("span", "age " + a.level, a.label); p.title = "Asked " + fmtD(r.ts, true);
          add(x, p, HL.urgent(r.title, r.detail) ? el("span", "age bad", "urgent") : null); return x; } }] : []).concat([
        { k: "status", l: "Answer", cls: "ww", card: "act", sortLabel: "Status", cell: function (r) { return answerCell(r.kind, r.item, { quick: C }); } }
      ]),
      ref: function (r) { return r.kind === "finance" ? r.id : "need:" + r.id; },
      empty: o.empty || "Nothing is waiting on you."
    });
  }
  // one row per bank/card transaction: date, payee, amount, account, question, one-click answers
  function txnTable(host, list, o) {
    o = o || {};
    var rows = list.map(function (f) { var x = HL.parseTxn(f.question) || {}; return { f: f, id: f.id, date: x.date || "", payee: x.payee || "", amount: x.amount === undefined ? null : x.amount, dir: x.dir || "", account: x.account || "", note: x.note || f.question || "", sugg: f.suggested_answer || "", status: f.status }; });
    var qb = HL.platformLink("QuickBooks", LINKS);
    table(host, {
      rows: rows, short: o.short, sort: { k: "conf", dir: "asc" },
      selects: [finStatusSel(rows, function (r) { return r.f; }, o.status === undefined ? "open" : o.status), { l: "Account", k: "account" }],
      cols: [
        { k: "date", l: "Date", cls: "nw", cell: function (r) { return hl(r.date ? fmtD(r.date) : "—", HL.route("finance", { group: "txn", q: r.id })); } },
        { k: "conf", l: "Conf.", cls: "nw", sortLabel: "Confidence (Low first)", get: function (r) { return HL.confRank(r.f) + "|" + (r.date || "9999"); }, cell: function (r) { return confEl(r.f); } },
        { k: "payee", l: "Payee", cls: o.full ? "nw" : "" },
        { k: "amount", l: "Amount", num: true, cell: function (r) { return r.amount === null ? "—" : (/deposit|refund|credit/.test(r.dir) ? "+" : "") + money(r.amount); } },
        { k: "account", l: "Account" },
        { k: "note", l: "Question", cls: o.full ? "w" : "ww", cell: function (r) {
          var x = [{ label: "QuickBooks", url: qb && qb.url }]; if (r.payee) x.push({ label: "Find receipt in Gmail", url: HL.gmailFind(r.payee + (r.amount === null ? "" : " " + r.amount.toFixed(2))) });
          return add(el("div"), clip(r.note), chipLinks(HL.itemLinks(LINKS, "fin:" + r.id, "").concat(x))); } }
      ].concat(o.full ? [{ k: "sugg", l: "Suggested", cls: "ww" }] : []).concat([
        { k: "status", l: "Your answer", cls: "ww", cell: function (r) { return answerCell("finance", r.f); } }
      ]),
      ref: function (r) { return r.id; }, empty: o.empty || "No transaction questions here.",
      total: function (rs) { var sp = 0, n = 0; rs.forEach(function (r) { if (r.amount !== null) { n++; sp += /deposit|refund|credit/.test(r.dir) ? 0 : r.amount; } }); return ["", "", rs.length + " items", money(sp)]; },
      reply: o.full ? { head: "Ask / comment", label: "Ask / comment", kind: "question", marker: function (r) { return r.status === "open"; } } : undefined
    });
  }
  // Home "Needs you": three labeled groups with counts; #group=agent|txn|other shows one
  function needsGroups(host, d, agentOnly) {
    clear(host); var G = needGroups(d), only = agentOnly ? "agent" : G[H.group] ? H.group : "";
    if (only && !agentOnly) { var c = merge(H, {}); delete c.group; host.appendChild(filterChip("Showing " + GROUPS.filter(function (g) { return g[0] === only; })[0][1], "#" + HL.qs(c) || "#")); }
    GROUPS.forEach(function (g) {
      if (only && only !== g[0]) return;
      var list = G[g[0]], sec = el("div", "grp"), hd = el("div", "grp-h"), body = el("div");
      add(hd, hl(g[1], "#" + HL.qs(merge(H, { group: g[0] })), "b"), el("span", "cnt", openCount(list) + " open · " + list.length + " shown"),
        g[0] !== "agent" ? hl("Finance page →", HL.route("finance", { group: g[0] })) : null);
      add(sec, hd, body); host.appendChild(sec);
      if (g[0] === "txn") txnTable(body, list, { short: true, empty: "No transaction questions waiting." });
      else needsTable(body, list, { short: true, empty: g[0] === "other" ? "No other finance questions right now." : "No agent approvals waiting." });
    });
  }
  function logTable(host, rows, agentSel) {
    table(host, {
      rows: rows, short: true, sort: { k: "ts", dir: "desc" }, selects: agentSel === false ? [] : [{ l: "Agent", k: "agent" }],
      cols: [
        { k: "ts", l: "Time (ET)", cls: "nw", cell: function (r) { return fmtD(r.ts, true); } },
        { k: "agent", l: "Agent", cls: "nw", cell: function (r) { return hl(r.agent, HL.route("board", { agent: r.agent })); } }, { k: "action", l: "Action", cls: "nw" },
        { k: "detail", l: "Detail", cls: "w", cell: function (r) { var w = el("div"); add(w, clip(r.detail || "")); var a = link(r.link, "link"); if (a) w.appendChild(a); return w; } }
      ], empty: "No log lines yet."
    });
  }
  var POLL = null;
  function pollLog(host, filterSel) {
    function want() { return filterSel ? (H.agent || "") : ""; }
    function sync() { if (!filterSel) return; var w = want(); if (w && ![].some.call(filterSel.options, function (o) { return o.value === w; })) filterSel.appendChild(new Option(w, w)); filterSel.value = w; }
    function go() {
      var w = want(), a = w ? "&agent=" + encodeURIComponent(w) : "";
      getJSON("/api/hub/log?limit=100" + a).then(function (j) {
        if (filterSel && filterSel.options.length <= 2) (j.agents || []).forEach(function (x) { if (![].some.call(filterSel.options, function (o) { return o.value === x.agent; })) filterSel.appendChild(new Option(x.agent + " (" + x.n + ")", x.agent)); });
        sync(); logTable(host, j.rows || [], false); var u = $("logUpd"); if (u) u.textContent = "updated " + new Date().toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
      }).catch(function (e) { var u = $("logUpd"); if (u) u.textContent = "log refresh failed (" + e.message + ")"; });
    }
    sync(); go();
    if (!POLL) { POLL = setInterval(go, 60000); if (filterSel) filterSel.addEventListener("change", function () { setHash(filterSel.value ? { agent: filterSel.value } : {}); }); }
  }

  // ---------- detail panel (drill-down) ----------
  function detailHost() {
    var h = $("detail"); if (h) return h;
    h = el("section", "pn det"); h.id = "detail"; var m = document.querySelector(".hub-main"), k = $("kpis");
    if (k && k.parentNode === m) m.insertBefore(h, k.nextSibling); else m.insertBefore(h, m.firstChild); return h;
  }
  function hideDetail() { var h = $("detail"); if (h) { clear(h); h.hidden = true; } }
  // o: {title, sub, close: hash params after closing, fields: [[label, value|Node]], links: [Node], table: cfg, ref, refKind}
  function showDetail(o) {
    var h = clear(detailHost()); h.hidden = false;
    var hd = el("div", "pn-h"), acts = el("div", "acts");
    (o.links || []).forEach(function (a) { if (a) acts.appendChild(a); });
    acts.appendChild(btn("btn-s line", "Close ✕", function () { setHash(o.close || {}); }));
    add(hd, add(el("div"), el("h2", null, o.title), o.sub ? el("span", "sub", " " + o.sub) : null), acts); h.appendChild(hd);
    if (o.fields && o.fields.length) {
      var f = el("div", "fields"); o.fields.forEach(function (x) { if (x[1] === null || x[1] === undefined || x[1] === "") return; var c = el("div", "f" + ((x[1] instanceof Node ? x[1].textContent : String(x[1])).length > 140 ? " wide" : "")); add(c, el("span", "l", x[0]), x[1] instanceof Node ? x[1] : el("span", "v", String(x[1]))); f.appendChild(c); });
      h.appendChild(f);
    }
    if (o.table) { var tw = el("div"); h.appendChild(tw); table(tw, o.table); }
    if (o.ref) { var cb = el("div", "pn-b"); cb.appendChild(commentBox(o.ref, o.refKind || "comment", "Comment or ask about this")); h.appendChild(cb); }
    if (o.scroll !== false) try { h.scrollIntoView({ block: "nearest" }); } catch (e) { /* old browsers */ }
  }
  function docTag(name, short) { var d = HL.doc(name, LINKS); if (!d) return null; var s = el("span", "doc", short ? d.split("/").pop() : "Doc: " + d); s.title = "Project doc " + d + " (open it in the MFA project)"; return s; }
  // Review cell: hub detail + platform + project doc
  function reviewCell(hubHref, platformLk, docName) {
    var w = el("div", "rev"); add(w, hl("Review", hubHref), ext(platformLk, "Open"), docName ? docTag(docName, true) : null); return w;
  }
  function filterChip(text, clearHref) { var w = el("div", "fbar"); add(w, el("span", "fchip", text), hl("Show all", clearHref)); return w; }

  // ---------- pages ----------
  var R = {};
  // Today (Zain 2026-11-16): operations only. No money tiles; content, deadlines, leads, agents, needs.
  var CHANNELS = [["YouTube", /^youtube/i], ["IG/FB", /^(instagram|facebook)/i], ["LinkedIn", /^linkedin/i], ["TikTok", /^tiktok/i],
    ["Pinterest", /^pinterest/i], ["Blog", /^blog/i], ["Newsletter", /^(newsletter|mailerlite|email)/i]];
  // channels the agents publish live on each run (not scheduled ahead): an empty day is grey, not red
  var LIVE_CH = { Pinterest: 1, Blog: 1, Newsletter: 1 };
  var CLOSED = /^(closed|lost|won|done|dropped|archived)$/i;
  function chOf(p) { for (var i = 0; i < CHANNELS.length; i++) if (CHANNELS[i][1].test(p || "")) return CHANNELS[i][0]; return null; }
  function daysBetween(a, b) { return Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 864e5); }
  R.home = function (d) {
    var t = today(), strip = clear($("kpis")), L = d.leads || [], C = d.calNext || [], DL = d.deadlines || [], AG = d.agents || [];
    var G = needGroups(merge(d, { financeOpen: [] })), days = [];
    for (var i = 0; i < 7; i++) days.push(addDays(t, i));
    // content grid
    var grid = {};
    C.forEach(function (r) { var c = chOf(r.platform); if (!c || days.indexOf(r.date) < 0) return; var k = c + "|" + r.date; (grid[k] = grid[k] || []).push(r); });
    var posts = 0, gapDays = 0, gapCh = [];
    CHANNELS.forEach(function (c) { var g = 0; days.forEach(function (dd) { var n = (grid[c[0] + "|" + dd] || []).length; posts += n; if (!n && !LIVE_CH[c[0]]) g++; }); if (g) { gapDays += g; gapCh.push(c[0] + " " + g); } });
    // dated items: deadlines table + lead reminders
    var items = DL.filter(function (x) { return x.status === "open"; }).map(function (x) { return { ref: "deadline:" + x.id, due: x.due, title: x.title, area: x.area || "", owner: x.owner || "", link: x.link, note: x.note, action: x.action, href: null }; });
    var dlText = items.map(function (x) { return x.title.toLowerCase(); }).join("\n");
    L.forEach(function (x) { if (x.reminder_at && !CLOSED.test(x.status || "") && dlText.indexOf(String(x.first_name || "~").toLowerCase()) < 0) items.push({ due: String(x.reminder_at).slice(0, 10), title: "Follow up: " + (x.first_name || "lead") + (x.topic ? " · " + x.topic : ""), area: "Leads", owner: "Leads", href: HL.route("leads", { range: "all" }) }); });
    items.sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; });
    var horizon = addDays(t, 14), soon = items.filter(function (x) { return x.due <= horizon; });
    var overdue = soon.filter(function (x) { return x.due < t; }).length, week = soon.filter(function (x) { return x.due <= addDays(t, 7); }).length;
    var openLeads = L.filter(function (x) { return !CLOSED.test(x.status || ""); }), waiting = L.filter(function (x) { return x.status === "new" || x.status === "drafted"; }).length;
    var stale = AG.filter(function (a) { return a.status === "Blocked" || !a.at || daysBetween(ymdET(a.at), t) > 3; });
    var reqOpen = (d.requests || []).filter(function (r) { return r.status !== "done"; }).length;
    // tiles
    kpi(strip, "Needs you", openCount(G.agent) + " open", "approvals and questions below", { bad: openCount(G.agent) > 0, scrollTo: "needs" });
    kpi(strip, "Due in 7 days", String(week), overdue ? overdue + " overdue" : "nothing overdue", { bad: overdue > 0, scrollTo: "dls" });
    kpi(strip, "Open leads", String(openLeads.length), waiting ? waiting + " waiting for a reply" : "all answered", { bad: waiting > 0, href: HL.route("leads", { range: "all" }) });
    kpi(strip, "Posts next 7 days", String(posts), "scheduled across " + CHANNELS.length + " channels", { scrollTo: "chm" });
    kpi(strip, "Schedule gaps", gapDays ? gapDays + " empty days" : "none", gapCh.join(" · ") || "every scheduled channel covered", { bad: gapDays > 0, scrollTo: "chm", title: "Days with nothing scheduled on YouTube, IG/FB, LinkedIn or TikTok" });
    kpi(strip, "Agents to check", String(stale.length), stale.map(function (a) { return a.agent; }).join(", ") || "all ran in the last 3 days", { bad: stale.length > 0, href: HL.route("board") });
    kpi(strip, "Your requests", reqOpen + " open", "sent from the hub", { href: HL.route("board", { tab: "hub" }) });
    // channel x day matrix
    var hm = clear($("chm")), tb = el("table", "chm"), hr = el("tr");
    hr.appendChild(el("th", null, ""));
    days.forEach(function (dd, j) { var th = el("th", j === 0 ? "td0" : null, j === 0 ? "Today" : new Date(dd + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", day: "numeric", timeZone: "UTC" })); hr.appendChild(th); });
    tb.appendChild(add(el("thead"), hr));
    var body = el("tbody");
    CHANNELS.forEach(function (c) {
      var tr = el("tr"); tr.appendChild(el("th", null, c[0]));
      days.forEach(function (dd) {
        var list = grid[c[0] + "|" + dd] || [], td = el("td", list.length ? "on" : LIVE_CH[c[0]] ? "live" : "gap");
        if (list.length) {
          var a = el("a", null, String(list.length)); a.href = list.length === 1 ? HL.route("calendar", { item: list[0].id }) : HL.route("calendar", { from: dd, to: dd });
          a.title = list.map(function (r) { return (r.time ? r.time + " " : "") + (r.title || r.platform); }).join("\n"); td.appendChild(a);
        } else { td.textContent = LIVE_CH[c[0]] ? "·" : "—"; td.title = LIVE_CH[c[0]] ? c[0] + " is published live on each agent run" : "Nothing scheduled on " + c[0] + " for " + fmtD(dd); }
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    tb.appendChild(body); hm.appendChild(add(el("div", "tw"), tb));
    hm.appendChild(add(el("p", "chm-note", "Grey dot = published live on each agent run (Blog, Pinterest, Newsletter). "), hl("Open the calendar", HL.route("calendar"))));
    // deadlines
    var dh = clear($("dls"));
    if (!soon.length) dh.appendChild(el("p", "empty", "Nothing dated in the next 14 days."));
    var ul = el("ul", "dl-list");
    soon.forEach(function (x) {
      var n = daysBetween(t, x.due), li = el("li", n < 0 ? "od" : n <= 2 ? "near" : null);
      var when = el("span", "dw", n < 0 ? Math.abs(n) + "d late" : n === 0 ? "Today" : n === 1 ? "Tomorrow" : fmtD(x.due));
      var main = el("span", "dt"); add(main, x.href ? hl(x.title, x.href) : (x.link && link(x.link, x.title + " ↗")) || x.title);
      main.title = x.title + (x.note ? "\n" + x.note : ""); 
      add(li, when, main, el("span", "da", x.owner && x.owner !== x.area ? x.area + " · " + who(x.owner) : x.area), x.ref ? linkRow(x.ref, x.title) : null, x.ref ? actionCell(x.ref, x.owner, x.action) : null);
      ul.appendChild(li);
    });
    dh.appendChild(ul);
    var later = items.length - soon.length; if (later > 0) dh.appendChild(el("p", "chm-note", later + " more after " + fmtD(horizon) + "."));
    // niche lanes: calendar notes carry "lane: <niche>"
    var lh = clear($("lanes")), LN = {}, end14 = addDays(t, 14);
    C.forEach(function (r) { if (r.date < t || r.date > end14) return; var m = /lane:\s*([a-z0-9 \-\/]+)/i.exec(r.note || ""); var k = m ? m[1].trim().toLowerCase() : "general"; (LN[k] = LN[k] || { n: 0, ch: {} }).n++; var c = chOf(r.platform); if (c) LN[k].ch[c] = 1; });
    var lk = Object.keys(LN).sort(function (a, b) { return LN[b].n - LN[a].n; }), lmax = lk.length ? LN[lk[0]].n : 1, lw = el("div", "lanes");
    lk.forEach(function (k) { var row = el("div", "lane"), bar = el("span", "lb"); bar.style.width = Math.max(4, Math.round(LN[k].n / lmax * 100)) + "%"; add(row, el("span", "ln", k), add(el("span", "lt"), bar), el("span", "lc", LN[k].n + " · " + Object.keys(LN[k].ch).join(", "))); lw.appendChild(row); });
    if (!lk.length) lw.appendChild(el("p", "empty", "No posts tagged with a lane yet."));
    lh.appendChild(lw);
    // search & AI visibility tiles (kpis search_*)
    var K = kmap(d.kpis), sh = clear($("srch")), sg = el("div", "kpis mini");
    [["search_google_clicks_28d", "https://search.google.com/search-console"], ["search_google_impr_28d", null], ["search_google_pos_28d", null], ["search_bing_clicks_28d", "https://www.bing.com/webmasters"], ["search_organic_sessions_28d", null], ["search_ai_referrals_28d", null], ["search_copilot_cited", null]].forEach(function (x) {
      var k = K[x[0]]; if (!k) return;
      kpi(sg, k.label, k.value === null || k.value === undefined ? "n/a" : n0(k.value), k.note || k.source || "", { stale: isStale(k.as_of, 24 * 8), asOf: k.as_of, bad: k.value === null, ext: x[1] ? { url: x[1], label: k.source } : null });
    });
    if (!sg.childNodes.length) sg.appendChild(el("p", "empty", "No search numbers yet; the AI-SEO run fills these Tue + Fri."));
    sh.appendChild(sg);
    needsGroups($("needs"), d, true);   // Today: agent approvals only (finance lives on /hub/finance/)
  };

  function agentLevel(a) { return a.status === "Blocked" ? "bad" : a.data && a.data.needs_zain ? "warn" : "ok"; }
  function failedLine(r) { return /^(blocked|fail|failed|error)$/i.test(r.action || "") || /\b(failed|error|couldn'?t|could not)\b/i.test(r.detail || ""); }
  R.board = function (d) {
    var ag = d.agents || [], w = WIN(), rl = RL(), t = today(), strip = clear($("kpis"));
    var LR = d.logRecent || [], logMin = (d.logMin || [])[0] && d.logMin[0].min_ts, ideas = d.ideas || [];
    var logOk = HL.covered(logMin ? ymdET(logMin) : null, w.from);
    // some agents log under several names; one card counts them all
    var CARD = { "hub inbox": "Hub", "hub keeper": "Hub", "stuck-item sweep": "Hub", hub: "Hub", "lead-followup": "Leads", "lead handler": "Leads", "ai-seo": "AI citations", "reel studio": "Social", "ads analytics": "Ads", "price check": "Site", "forms qa": "Site" };
    var cardOf = function (n) { return CARD[String(n || "").toLowerCase()] || n; }, runs = {}, lastLog = {};
    LR.forEach(function (r) { var c = cardOf(r.agent); if (inWin(ymdET(r.ts), w)) runs[c] = (runs[c] || 0) + 1; if (!lastLog[c] || r.ts > lastLog[c]) lastLog[c] = r.ts; });
    ag.forEach(function (a) { if (lastLog[a.agent] && (!a.at || Date.parse(lastLog[a.agent]) > Date.parse(a.at))) a.at = lastLog[a.agent]; });
    var off = ag.filter(function (a) { return a.status === "Paused"; }).length, bl = ag.filter(function (a) { return a.status === "Blocked"; }).length, wait = ag.filter(function (a) { return a.data.needs_zain && a.status !== "Paused"; }).length, tot = Object.keys(runs).reduce(function (n, k) { return n + (/^zain/i.test(k) ? 0 : runs[k]); }, 0);
    kpi(strip, "Active agents", String(ag.length - off - bl), "of " + ag.length, { scrollTo: "agents" });
    kpi(strip, "Blocked", String(bl), bl ? "can't move yet" : "none stuck", { bad: bl > 0, href: HL.route("board", { status: "Blocked" }) });
    kpi(strip, "Paused", String(off), "switched off", { href: HL.route("board", { status: "Paused" }) });
    kpi(strip, "Waiting on you", String(wait), "agents", { scrollTo: "agents" });
    if (logOk) kpi(strip, "Jobs logged · " + rl, String(tot), "by all agents", { href: HL.route("log") });
    teamTalk(ag);
    agentList($("agents"), ag, runs, LR, cardOf, logOk ? rl : "");
    table($("ideas"), {
      rows: ideas, cards: true, sort: { k: "at", dir: "desc" }, selects: [{ l: "Status", k: "status" }, { l: "Owner", get: function (i) { return i.data.owner || ""; } }],
      cols: [
        { k: "at", l: "Added", cls: "nw", cell: function (i) { return fmtD(i.at); } },
        { k: "status", l: "Status", cell: function (i) { return pill(i.status); } },
        { k: "title", l: "Idea", cls: "w", card: "head", cell: function (i) { return rich(i.title, { head: true }); } },
        { k: "owner", l: "Owner", get: function (i) { return i.data.owner || ""; }, cell: function (i) { return i.data.owner ? hl(i.data.owner, HL.route("board", { agent: i.data.owner })) : ""; } },
        { k: "prog", l: "Progress", cls: "ww", get: function (i) { return (i.data.progress || "") + (i.data.progress_note ? ": " + i.data.progress_note : ""); }, cell: function (i) { return rich((i.data.progress ? i.data.progress.replace(/_/g, " ") + ": " : "") + (i.data.progress_note || "")); } },
        { k: "up", l: "Upside", cls: "ww", get: function (i) { return i.data.upside || ""; }, cell: function (i) { return rich(i.data.upside || ""); } }
      ], ref: function (i) { return i.id; }, empty: "No ideas synced yet. Agents add them with tools/hub_sync.md."
    });
  };

  // One short row per agent; a tap opens the full output, what it needs and its last jobs. Paused agents sit in one closed group.
  function agentList(host, ag, runs, LR, cardOf, rl) {
    if (!host) return; clear(host); var R0 = { Blocked: 0 }, quiet = el("details", "sw-old ag-q"), nq = 0;
    var plain = function (t) { return String(t || "").split("\n")[0].replace(/\*\*/g, "").replace(/^- /, ""); }, day = function (t) { return /^\d{4}-\d\d-\d\dT/.test(t || "") ? fmtD(t, true) : t || ""; };
    ag.slice().sort(function (a, b) { return (a.status in R0 ? 0 : a.data.needs_zain ? 1 : 2) - (b.status in R0 ? 0 : b.data.needs_zain ? 1 : 2) || String(a.agent).localeCompare(String(b.agent)); }).forEach(function (a) {
      var off = a.status === "Paused", st = off ? ["Paused", "g-closed"] : a.status === "Blocked" ? ["Blocked", "g-blocked"] : ["Active", "g-done"], n = runs[a.agent] || 0;
      var box = el("details", "ag-d"), sm = el("summary"), body = el("div", "ag-b"), drawn = false;
      add(sm, el("b", "", { TaxSavings: "Tax savings", SocialComments: "Social comments", LeadEngine: "Lead engine" }[a.agent] || a.agent), el("span", "pill " + st[1], st[0]), el("span", "ag-o", plain(a.data.last_result) || a.title || ""), el("span", "ag-w", off ? "" : a.data.needs_zain ? "Needs you: " + plain(a.data.needs_zain) : (rl && n ? n + (n === 1 ? " job" : " jobs") + " in " + rl.replace("d", " days") : "")));
      var draw = function () {
        if (drawn) return; drawn = true; var sec = function (t, x) { return add(el("div", "sw-s"), el("h3", "", t), x); }, l = el("div", "sw-col"), r = el("div", "sw-col");
        add(l, el("p", "muted", a.title || ""), a.data.last_result ? sec("Last output", rich(a.data.last_result)) : null, a.data.now ? sec("Now", el("p", "", a.data.now)) : null, a.data.next_steps ? sec("Next steps", rich(a.data.next_steps)) : null);
        if (a.data.needs_zain && !off) add(r, sec("Needs you", add(el("div"), rich(a.data.needs_zain), chipLinks(HL.itemLinks(null, null, a.data.needs_zain)))));
        add(r, sec("Schedule", el("p", "", [a.data.schedule, a.data.next_run && !off ? "Next: " + day(a.data.next_run) : "", a.at ? "Last: " + fmtD(a.at, true) : ""].filter(Boolean).join(" · ") || "Not scheduled")));
        var jobs = LR.filter(function (x) { return cardOf(x.agent) === a.agent; }).slice(0, 5); if (jobs.length) { var ul = el("ul", "sw-pts"); jobs.forEach(function (x) { ul.appendChild(add(lt("li", "", x.detail || x.action), el("span", "muted", " · " + fmtD(x.ts, true)))); }); add(r, sec("Last jobs", ul)); }
        add(r, commentBox(a.id, "comment", "Tell " + a.agent + " something")); add(body, l, r);
      };
      box.addEventListener("toggle", function () { if (box.open) draw(); }); if (H.agent === a.agent) { draw(); box.open = true; }
      add(box, sm, body); if (off) { quiet.appendChild(box); nq++; if (H.agent === a.agent) quiet.open = true; } else host.appendChild(box);
    });
    if (nq) { quiet.insertBefore(el("summary", "", "Paused (" + nq + ")"), quiet.firstChild); host.appendChild(quiet); }
  }

  // ----- Calendar: one row per piece of content, one cell group per platform (matrix) -----
  var PCOLS = [["LI", "LinkedIn"], ["IG/FB", "Instagram + Facebook (Meta shows the Facebook copy's numbers)"], ["TT", "TikTok"], ["YT", "YouTube Shorts"], ["Pin", "Pinterest"], ["Blog", "Blog"], ["NL", "Newsletter"]];
  function pcol(p) { return { LinkedIn: "LI", "Instagram+Facebook": "IG/FB", Instagram: "IG/FB", Facebook: "IG/FB", TikTok: "TT", "YouTube Shorts": "YT", Pinterest: "Pin", Blog: "Blog", Newsletter: "NL" }[p] || p; }
  var STOP = { a: 1, an: 1, the: 1, for: 1, of: 1, in: 1, to: 1, and: 1, your: 1, you: 1, is: 1, on: 1, mfa: 1, insights: 1, reel: 1, image: 1, blog: 1, rerun: 1, re: 1, run: 1, post: 1, caption: 1, copy: 1, second: 1, what: 1, do: 1, does: 1, my: 1, it: 1, s: 1 };
  function ckey(i) {
    var t = String(i.title || "").toLowerCase();
    if (/not logged|caption not shown|^pin [a-z]\d+$/.test(t)) return "solo:" + i.id;
    var w = t.replace(/\(.*?\)/g, " ").replace(/^pin [a-z]\d+:\s*/, "").replace(/[^a-z0-9$]+/g, " ").split(" ").filter(function (x) { return x && !STOP[x]; });
    return w.length ? w.slice(0, 4).join(" ") : "solo:" + i.id;
  }
  var TOPICS = [["1099", /1099|contractor|w-9|w-8/], ["LLC / S corp", /llc|s corp|2553|1120|1065|annual report/], ["Artists & creators", /artist|art |commission|paint|creator/], ["Year-end", /dec 31|year-end|year end|before dec/], ["Estimates & deadlines", /estimate|quarterly|deadline|late|penalt|oct/], ["Students & visas", /opt|f-1|student|campus/], ["Drivers & mileage", /mileage|miles|driver|rideshare/], ["Deductions & credits", /deduct|write-off|credit|charit|salt|overtime|senior|gift/], ["AI & tools", /ai |chatgpt|calculator|tracker|bookkeeping app/]];
  function topic(t) { t = String(t || "").toLowerCase() + " "; for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i][1].test(t)) return TOPICS[i][0]; return "Other"; }
  function cstat(i, t) { return i.status === "published" ? "published" : i.status === "missed" ? "missed" : (i.date < t ? "missed?" : "scheduled"); }
  var CS = { from: null, to: null, status: "all", plat: "", topic: "", q: "", sort: "date", dir: "desc", open: {} };
  var YMD = /^\d{4}-\d{2}-\d{2}$/;
  // calendar slicers live in the URL hash (back button + shareable links)
  function csFromHash(t) {
    CS.from = YMD.test(H.from || "") ? H.from : WIN().from; CS.to = YMD.test(H.to || "") ? H.to : addDays(t, 14);
    CS.status = ["published", "scheduled", "missed"].indexOf(H.status) >= 0 ? H.status : "all";
    CS.plat = PCOLS.some(function (p) { return p[0] === H.plat; }) ? H.plat : "";
    CS.topic = H.topic || ""; CS.q = (H.q || "").toLowerCase();
    CS.sort = ["date", "title", "topic", "tot"].concat(PCOLS.map(function (p) { return p[0]; })).indexOf(H.sort) >= 0 ? H.sort : "date"; CS.dir = H.dir === "asc" ? "asc" : "desc";
  }
  function calSet(ch) { var n = merge(H, ch); delete n.item; if (ch.item) n.item = ch.item; setHash(n); }
  // ---------- Totals by period (Zain 2026-11-29: "total views and total clicks ... last week, last month, last quarter") ----------
  // Account-level daily totals per platform from ads_metrics (window_days = 1), written by the agents from Windsor.ai / each platform.
  function periods(t) {
    var y = +t.slice(0, 4), m = +t.slice(5, 7), dow = (new Date(t + "T12:00:00Z").getUTCDay() + 6) % 7, mon = addDays(t, -dow);
    var ym = function (yy, mm) { while (mm < 1) { mm += 12; yy--; } while (mm > 12) { mm -= 12; yy++; } return yy + "-" + (mm < 10 ? "0" : "") + mm; };
    var mEnd = function (yy, mm) { return addDays(ym(yy, mm + 1) + "-01", -1); };
    var q0 = Math.floor((m - 1) / 3) * 3 + 1;
    return [
      ["7d", "Last 7 days", addDays(t, -6), t, addDays(t, -13), addDays(t, -7)],
      ["lw", "Last week", addDays(mon, -7), addDays(mon, -1), addDays(mon, -14), addDays(mon, -8)],
      ["tm", "This month", ym(y, m) + "-01", t, ym(y, m - 1) + "-01", addDays(ym(y, m - 1) + "-01", +t.slice(8, 10) - 1)],
      ["lm", "Last month", ym(y, m - 1) + "-01", mEnd(y, m - 1), ym(y, m - 2) + "-01", mEnd(y, m - 2)],
      ["30d", "Last 30 days", addDays(t, -29), t, addDays(t, -59), addDays(t, -30)],
      ["tq", "This quarter", ym(y, q0) + "-01", t, ym(y, q0 - 3) + "-01", addDays(ym(y, q0 - 3) + "-01", Math.round((new Date(t + "T12:00:00Z") - new Date(ym(y, q0) + "-01T12:00:00Z")) / 864e5))],
      ["lq", "Last quarter", ym(y, q0 - 3) + "-01", mEnd(y, q0 - 1), ym(y, q0 - 6) + "-01", mEnd(y, q0 - 4)],
      ["ytd", "Year to date", y + "-01-01", t, (y - 1) + "-01-01", (y - 1) + t.slice(4)]
    ];
  }
  function totals(list) {
    var host = $("tot"), barH = $("totBar"); if (!host || !barH) return;
    var t = today(), P = periods(t), k = H.tp || "30d", cur = P.filter(function (p) { return p[0] === k; })[0] || P[4];
    clear(barH);
    P.forEach(function (p) { var a = el("a", "ev-chip" + (p[0] === cur[0] ? " on" : ""), p[1]); a.href = "#" + HL.qs(merge(H, { tp: p[0] })); barH.appendChild(a); });
    var from = cur[2], to = cur[3] > t ? t : cur[3], days = Math.round((new Date(to + "T12:00:00Z") - new Date(from + "T12:00:00Z")) / 864e5) + 1;
    var LBL = { Instagram: "Instagram · views", TikTok: "TikTok · video views", "Google Search": "Google Search · site impressions / clicks", "Google Ads": "Google Ads · impressions / clicks",
      Facebook: "Facebook · views", "YouTube Shorts": "YouTube Shorts · views", LinkedIn: "LinkedIn · impressions" };
    var by = {}, first = {};
    (list || []).forEach(function (r) {
      var p = r.platform; if (!first[p] || r.date < first[p]) first[p] = r.date;
      var b = by[p] = by[p] || { platform: p, v: 0, c: 0, cn: false, dd: {}, pv: 0, pd: {} };
      if (r.date >= from && r.date <= to) { b.v += r.impressions || 0; if (r.clicks !== null && r.clicks !== undefined) { b.c += r.clicks; b.cn = true; } b.dd[r.date] = 1; }
      if (r.date >= cur[4] && r.date <= cur[5]) { b.pv += r.impressions || 0; b.pd[r.date] = 1; }
    });
    var rows = Object.keys(by).map(function (p) { var b = by[p]; b.days = Object.keys(b.dd).length; b.pdays = Object.keys(b.pd).length; b.label = LBL[p] || p; return b; }).filter(function (b) { return b.days || b.pdays; });
    var sub = $("totSub"); if (sub) sub.textContent = fmtD(from) + " – " + fmtD(to) + " · " + days + " days · account totals from each platform (not per post)";
    table(host, {
      rows: rows, search: false, sort: { k: "v", dir: "desc" },
      cols: [
        { k: "label", l: "Channel", cls: "nw", cell: function (b) { var w = el("div"); add(w, el("b", null, b.label)); if (b.days < days) { var m = el("div", "muted", "data for " + b.days + " of " + days + " days" + (first[b.platform] ? " · starts " + fmtD(first[b.platform]) : "")); w.appendChild(m); } return w; } },
        { k: "v", l: "Views / impressions", num: true, get: function (b) { return b.days ? b.v : null; } },
        { k: "c", l: "Clicks", num: true, get: function (b) { return b.cn ? b.c : null; } },
        { k: "pv", l: "Prior period", num: true, get: function (b) { return b.pdays ? b.pv : null; } },
        { k: "dl", l: "Change", num: true, get: function (b) { return b.pdays && b.pv ? Math.round(100 * (b.v - b.pv) / b.pv) : null; }, cell: function (b) { if (!b.days || !b.pdays || !b.pv || b.pdays < b.days) return el("span", "muted", "n/a"); var x = Math.round(100 * (b.v - b.pv) / b.pv); return el("span", x >= 0 ? "up" : "down", (x >= 0 ? "▲ " : "▼ ") + Math.abs(x) + "%"); } }
      ],
      total: function (rs) { var v = 0, c = 0, pv = 0, cv = 0; rs.forEach(function (b) { v += b.v; c += b.cn ? b.c : 0; if (b.days && b.pdays >= b.days) { pv += b.pv; cv += b.v; } });
        return ["Total", n0(v), n0(c), pv ? n0(pv) : "—", pv ? (cv >= pv ? "▲ " : "▼ ") + Math.abs(Math.round(100 * (cv - pv) / pv)) + "%" : ""]; },
      empty: "No account totals for this period yet."
    });
  }

  R.calendar = function (d) {
    totals(d.metricsDaily);
    var items = d.calendar || [], t = today();
    csFromHash(t);
    var groups = {};
    items.forEach(function (i) { var k = ckey(i), g = groups[k] = groups[k] || { key: k, items: [], cells: {} }; g.items.push(i); });
    Object.keys(groups).forEach(function (k) {
      var g = groups[k]; g.items.sort(function (a, b) { return (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")); });
      var main = g.items.filter(function (i) { return !/not logged|caption not shown/i.test(i.title || ""); })[0] || g.items[0];
      g.date = g.items[0].date; g.title = main.title; g.topic = topic(g.items.map(function (i) { return i.title; }).join(" "));
      g.items.forEach(function (i) { var c = pcol(i.platform); (g.cells[c] = g.cells[c] || []).push(i); });
    });
    function inSlice(i) {
      if (i.date < CS.from || i.date > CS.to) return false;
      if (CS.plat && pcol(i.platform) !== CS.plat) return false;
      var s = cstat(i, t); if (CS.status !== "all" && s.replace("?", "") !== CS.status) return false;
      return true;
    }
    var rows = Object.keys(groups).map(function (k) {
      var g = groups[k], its = g.items.filter(inSlice); if (!its.length) return null;
      if (CS.topic && g.topic !== CS.topic) return null;
      if (CS.q && (g.title + " " + its.map(function (i) { return i.title + " " + i.platform; }).join(" ")).toLowerCase().indexOf(CS.q) < 0) return null;
      var r = { g: g, its: its, date: its[0].date, title: g.title, topic: g.topic, tot: { i: 0, c: 0, e: 0 }, by: {} };
      its.forEach(function (i) { var c = pcol(i.platform), b = r.by[c] = r.by[c] || { i: null, c: null, e: null, items: [] }; b.items.push(i);
        ["impressions", "clicks", "engagements"].forEach(function (m, j) { var kk = "ice"[j]; if (i[m] !== null && i[m] !== undefined) { b[kk] = (b[kk] || 0) + i[m]; r.tot[kk] += i[m]; } }); });
      return r;
    }).filter(Boolean);
    // KPI strip with sparklines (follows the slicers)
    var flat = []; rows.forEach(function (r) { flat = flat.concat(r.its); });
    var pub = flat.filter(function (i) { return i.status === "published"; }), days = lastDays(SPAN() === 30 ? 30 : 14, t), w = WIN(), rl = RL();
    rangeBar({ drop: ["from", "to"], note: "drives the tiles and the matrix start date (set From/To to override)" });
    var since = ((d.calSince || [])[0] || {}).min_date || items.map(function (i) { return i.date; }).sort()[0] || null, curOk = HL.covered(since, w.from), prevOk = HL.covered(since, w.pFrom);
    function daily(m) { var o = days.map(function (dd) { return pub.filter(function (i) { return i.date === dd; }).reduce(function (s, i) { return s + (m ? (i[m] || 0) : 1); }, 0); }); return o; }
    var MD = (d.metricsDaily || []), mdSince = MD.map(function (r) { return r.date; }).sort()[0] || null;
    function acct(m, a, b) { return MD.reduce(function (s0, r) { return r.date >= a && r.date <= b && r[m] !== null && r[m] !== undefined ? s0 + r[m] : s0; }, 0); }
    function acctDaily(m) { return days.map(function (dd) { return acct(m, dd, dd); }); }
    function per(m, a, b) { return items.filter(function (i) { return i.status === "published" && i.date >= a && i.date <= b && (!CS.plat || pcol(i.platform) === CS.plat); }).reduce(function (s, i) { return s + (m ? (i[m] || 0) : 1); }, 0); }
    var strip = clear($("kpis"));
    // Views + clicks come from the account totals (every channel, Totals by period below); the per-post tiles kept 0 when agents didn't log post numbers
    ["impressions", "clicks"].forEach(function (m) {
      var ok = HL.covered(mdSince, w.from), pok = HL.covered(mdSince, w.pFrom), cur = acct(m, w.from, w.to), prev = pok ? acct(m, w.pFrom, w.pTo) : null;
      kpi(strip, (m === "impressions" ? "Total views · " : "Total clicks · ") + rl, ok ? n0(cur) : "n/a", !ok ? NA("totals start " + fmtD(mdSince)) : pok ? "prior " + n0(prev) : "prior: n/a until data builds", { delta: ok && pok ? delta(cur, prev) : null, spark: acctDaily(m), href: "#" + HL.qs(merge(H, { tp: RK() === "7d" ? "7d" : "30d" })) });
    });
    [["Published", null], ["Engagements", "engagements"], ["Leads", "leads"]].forEach(function (x) {
      var cur = per(x[1], w.from, w.to), prev = prevOk ? per(x[1], w.pFrom, w.pTo) : null;
      kpi(strip, x[0] + " · " + rl, curOk ? n0(cur) : "n/a", !curOk ? NA("calendar starts " + fmtD(since)) : prevOk ? "prior " + n0(prev) : "prior " + rl + ": n/a until data builds", { delta: curOk && prevOk ? delta(cur, prev) : null, spark: daily(x[1]), href: HL.route("calendar", { range: RK(), status: "published", from: w.from, to: w.to, sort: x[1] ? "tot" : "date" }) });
    });
    kpi(strip, "Scheduled next 7d", String(items.filter(function (i) { return i.status === "scheduled" && i.date >= t && i.date <= addDays(t, 7); }).length), "in the queue", { href: HL.route("calendar", { status: "scheduled", from: t, to: addDays(t, 7), dir: "asc" }) });
    var miss = items.filter(function (i) { return cstat(i, t) !== "published" && cstat(i, t) !== "scheduled"; }).length;
    kpi(strip, "Missed / unconfirmed", String(miss), "past rows not published", { bad: miss > 0, href: HL.route("calendar", { status: "missed", from: addDays(t, -90), to: t }) });
    var nl = items.filter(function (i) { return /not logged/i.test(i.title || ""); }).length;
    kpi(strip, "Titles not logged", String(nl), "rows to fix", { bad: nl > 0, href: HL.route("calendar", { q: "not logged", from: addDays(t, -90), to: addDays(t, 30) }) });
    // slicers
    var sl = clear($("slicers"));
    function sel(label, opts, val, key) { var s = el("select", "fld"); s.setAttribute("aria-label", label); opts.forEach(function (o) { s.appendChild(new Option(o[1], o[0])); }); s.value = val; s.addEventListener("change", function () { var c = {}; c[key] = s.value; calSet(c); }); return s; }
    function date(label, val, key) { var i = el("input", "fld"); i.type = "date"; i.value = val; i.setAttribute("aria-label", label); i.addEventListener("change", function () { if (YMD.test(i.value)) { var c = {}; c[key] = i.value; calSet(c); } }); return i; }
    var q = el("input", "fld"); q.type = "search"; q.placeholder = "Search titles…"; q.value = CS.q; q.setAttribute("aria-label", "Search");
    q.value = H.q || ""; q.addEventListener("change", function () { calSet({ q: q.value.trim() }); });
    var st = el("div", "chips"); [["all", "All"], ["published", "Published"], ["scheduled", "Scheduled"], ["missed", "Missed"]].forEach(function (o) { var b = btn("chip", o[1], function () { calSet({ status: o[0] === "all" ? "" : o[0] }); }); b.setAttribute("aria-pressed", String(CS.status === o[0])); st.appendChild(b); });
    add(sl, st, sel("Platform", [["", "All platforms"]].concat(PCOLS.map(function (p) { return [p[0], p[0]]; })), CS.plat, "plat"),
      sel("Topic", [["", "All topics"]].concat(TOPICS.map(function (x) { return [x[0], x[0]]; })).concat([["Other", "Other"]]), CS.topic, "topic"),
      add(el("span", "muted"), "From "), date("From", CS.from, "from"), add(el("span", "muted"), " to "), date("To", CS.to, "to"), q,
      btn("btn-s line", "Reset", function () { CS.open = {}; setHash(H.range ? { range: H.range } : {}); }));
    var ob = el("span", "open-bar"); add(ob, el("span", "muted", "Open: "));
    [["LinkedIn", "LinkedIn"], ["Meta", "Meta"], ["TikTok", "TikTok"], ["YouTube Shorts", "YouTube"], ["Pinterest", "Pinterest"], ["Blog", "Blog"], ["MailerLite", "MailerLite"]].forEach(function (x) { var a = ext(HL.platformLink(x[0], LINKS), x[1]); if (a) ob.appendChild(a); });
    sl.appendChild(ob);
    // matrix
    var maxI = 1; rows.forEach(function (r) { PCOLS.forEach(function (p) { var b = r.by[p[0]]; if (b && b.i > maxI) maxI = b.i; }); });
    function sv(r, k) { if (k === "date") return r.date; if (k === "title") return r.title; if (k === "topic") return r.topic; if (k === "tot") return r.tot.i; var b = r.by[k]; return b ? (b.i === null ? -1 : b.i) : -2; }
    rows.sort(function (a, b) { var x = sv(a, CS.sort), y = sv(b, CS.sort), c = typeof x === "number" ? x - y : String(x).localeCompare(String(y)); return CS.dir === "asc" ? c : -c; });
    var tbl = el("table", "dt mx"), th = el("thead"), hr = el("tr");
    [["date", "Date"], ["title", "Content"], ["topic", "Topic"]].concat(PCOLS.map(function (p) { return [p[0], p[0], p[1]]; })).concat([["tot", "Total"]]).forEach(function (h) {
      var c = el("th", h[0] === "date" || h[0] === "title" || h[0] === "topic" ? "" : h[0] === "tot" ? "n" : "c", h[1]); if (h[2]) c.title = h[2] + " · impressions · clicks · engagements";
      if (CS.sort === h[0]) c.setAttribute("data-dir", CS.dir);
      c.addEventListener("click", function () { calSet(CS.sort === h[0] ? { sort: h[0], dir: CS.dir === "asc" ? "desc" : "asc" } : { sort: h[0], dir: h[0] === "title" || h[0] === "topic" ? "asc" : "desc" }); });
      hr.appendChild(c);
    });
    add(th, hr); var bd = el("tbody");
    function metric(b, k, its) {
      if (b[k] !== null) return n0(b[k]);
      var pubd = its.filter(function (i) { return i.status === "published"; });
      if (pubd.length && pubd.every(function (i) { return i.note || i.metrics_at; })) return "n/a";
      return "";
    }
    rows.forEach(function (r) {
      var tr = el("tr", "mrow"), open = !!CS.open[r.g.key];
      var t1 = el("td", "nw"); t1.textContent = fmtD(r.date); tr.appendChild(t1);
      var t2 = el("td", "w"), tb = btn("reply", (open ? "▾ " : "▸ ") + (r.title || ""), function () { CS.open[r.g.key] = !open; R.calendar(d); }); tb.title = "Show every post in this group"; t2.appendChild(tb); tr.appendChild(t2);
      tr.appendChild(el("td", "nw muted", r.topic));
      PCOLS.forEach(function (p) {
        var b = r.by[p[0]], td = el("td", "mc");
        if (b) {
          var sts = b.items.map(function (i) { return cstat(i, t); }), s = sts.indexOf("missed") >= 0 || sts.indexOf("missed?") >= 0 ? "missed" : sts.indexOf("scheduled") >= 0 && sts.indexOf("published") < 0 ? "scheduled" : "published";
          var dot = el("i", "dot " + s), m = el("span", "mono", [metric(b, "i", b.items), metric(b, "c", b.items), metric(b, "e", b.items)].join("·").replace(/^··$/, ""));
          var cl = hl("", "#" + HL.qs(merge(H, { item: b.items[0].id })), "cell"); add(cl, dot, m); td.appendChild(cl);
          if (H.item && b.items.some(function (i) { return i.id === H.item; })) td.classList.add("sel");
          if (b.i) td.style.background = "rgba(176,141,63," + (0.06 + 0.42 * b.i / maxI).toFixed(3) + ")";
          td.title = b.items.map(function (i) { return p[0] + " · " + fmtD(i.date) + (i.time && !i.time_tbc ? " " + i.time : "") + " · " + cstat(i, t) + "\n" + i.title + "\nimpr " + n0(i.impressions) + " · clicks " + n0(i.clicks) + " · eng " + n0(i.engagements) + (i.note ? "\n" + i.note : "") + (i.metrics_at ? "\nmetrics as of " + fmtD(i.metrics_at, true) : ""); }).join("\n\n");
        }
        tr.appendChild(td);
      });
      var hasM = r.its.some(function (i) { return i.impressions !== null && i.impressions !== undefined; });
      var tt = el("td", "n mono", hasM ? n0(r.tot.i) + "·" + n0(r.tot.c) + "·" + n0(r.tot.e) : ""); tr.appendChild(tt);
      bd.appendChild(tr);
      if (open) {
        var sub = el("tr", "subrow"), c = el("td"); c.colSpan = PCOLS.length + 4; var host = el("div"); c.appendChild(host); sub.appendChild(c); bd.appendChild(sub);
        table(host, { rows: r.g.items, search: false, sort: { k: "date", dir: "asc" },
          cols: [{ k: "date", l: "Date", cls: "nw", get: function (i) { return i.date + (i.time || ""); }, cell: function (i) { return fmtD(i.date) + (i.time && !i.time_tbc ? " " + i.time : " · TBC"); } },
            { k: "platform", l: "Platform", cls: "nw" }, { k: "title", l: "Title", cls: "w", cell: function (i) { var w = el("div"); add(w, i.title || ""); var a = link(i.link, "open"); if (a) { w.appendChild(document.createTextNode(" ")); w.appendChild(a); } if (i.note) w.appendChild(el("div", "muted", i.note)); return w; } },
            { k: "status", l: "Status", cell: function (i) { return pill(cstat(i, t).replace("?", "")); } }, { k: "impressions", l: "Impr", num: true }, { k: "clicks", l: "Clicks", num: true }, { k: "engagements", l: "Eng", num: true }, { k: "leads", l: "Leads", num: true }, { k: "agent", l: "Agent", cls: "nw" }],
          ref: function (i) { return i.id; } });
      }
    });
    var tot = { i: 0, c: 0, e: 0 }; rows.forEach(function (r) { tot.i += r.tot.i; tot.c += r.tot.c; tot.e += r.tot.e; });
    var tr2 = el("tr", "total"); add(tr2, el("td", "", "Total"), el("td", "", rows.length + " pieces · " + flat.length + " posts"), el("td"));
    PCOLS.forEach(function (p) { var s = { i: 0, c: 0, e: 0, n: 0 }; rows.forEach(function (r) { var b = r.by[p[0]]; if (b) { s.n++; s.i += b.i || 0; s.c += b.c || 0; s.e += b.e || 0; } }); tr2.appendChild(el("td", "n mono", s.n ? n0(s.i) + "·" + n0(s.c) + "·" + n0(s.e) : "")); });
    tr2.appendChild(el("td", "n mono", n0(tot.i) + "·" + n0(tot.c) + "·" + n0(tot.e))); bd.appendChild(tr2);
    add(tbl, th, bd); var w = clear($("cal")); w.appendChild(tbl); if (!rows.length) w.appendChild(el("div", "empty", "Nothing matches these slicers.")); fit(w);
    var latestM = items.map(function (i) { return i.metrics_at || ""; }).sort().pop();
    $("calMeta").textContent = "Click any cell for the post · cells: impressions·clicks·engagements · dot: green published, gold scheduled, red missed/unconfirmed · n/a = the platform doesn't report it (hover) · " + (latestM ? "metrics as of " + fmtD(latestM, true) : "no metrics yet");
    calDetail(items, t);
  };
  function calDetail(items, t) {
    var it = H.item && items.filter(function (i) { return i.id === H.item; })[0];
    if (!H.item) { hideDetail(); return; }
    var close = merge(H, {}); delete close.item;
    if (!it) { showDetail({ title: "Post not found", sub: "it may be outside the last 90 days", close: close, fields: [["Id", H.item]] }); return; }
    var g = items.filter(function (i) { return ckey(i) === ckey(it) && pcol(i.platform) === pcol(it.platform) && i.id !== it.id; });
    var na = function (v) { return v === null || v === undefined ? (it.status === "published" ? (it.note || it.metrics_at ? "n/a" : "not pulled yet") : "—") : n0(v); };
    var statsLk = HL.safeUrl(it.stats_link) ? { label: "Stats", url: it.stats_link } : HL.platformLink(it.platform, LINKS);
    showDetail({
      title: it.title || "(untitled)", sub: it.platform + " · " + fmtD(it.date) + (it.time && !it.time_tbc ? " " + it.time : " · time TBC"), close: close,
      links: [link(it.link, "Open post ↗"), ext(statsLk, statsLk && statsLk.label === "Stats" ? "Stats" : null), hl("All " + pcol(it.platform) + " posts", HL.route("calendar", { plat: pcol(it.platform), from: CS.from, to: CS.to })), docTag(it.platform)],
      fields: [["Status", pill(cstat(it, t).replace("?", ""))], ["Impressions", na(it.impressions)], ["Clicks", na(it.clicks)], ["Engagements", na(it.engagements)], ["Leads", na(it.leads)],
        ["CTR", it.impressions ? pct(it.clicks || 0, it.impressions) : ""], ["Metrics as of", it.metrics_at ? fmtD(it.metrics_at, true) : ""], ["Agent", it.agent], ["Source", it.source], ["Note", it.note]],
      table: g.length ? { rows: g, search: false, short: true, sort: { k: "date", dir: "asc" }, cols: [{ k: "date", l: "Other posts in this cell", cls: "nw", cell: function (i) { return hl(fmtD(i.date) + (i.time && !i.time_tbc ? " " + i.time : ""), "#" + HL.qs(merge(H, { item: i.id }))); } }, { k: "title", l: "Title", cls: "w" }, { k: "impressions", l: "Impr", num: true }, { k: "clicks", l: "Clicks", num: true }, { k: "engagements", l: "Eng", num: true }] } : null,
      ref: it.id
    });
  }

  R.ads = function (d) {
    var t = today(), rk = RK(), rl = RL(), w = WIN(), P = adsModel(d.ads), keys = Object.keys(P).sort(function (a, b) { return (P[b].paid - P[a].paid) || a.localeCompare(b); });
    var A = function (p) { return HL.route("ads", merge({ range: rk }, p)); }, ps = function (k) { return HL.slug(k); };
    rangeBar({ note: "drives the table, charts, daily rows and the detail panel" });
    setTitle("plat", "Platforms · " + (rk === "today" ? "today" : "today and " + rl));
    var rows = keys.map(function (k) { var p = P[k], s = p.s || { i: null, c: null, s: null, v: null }; return { k: k, p: p, type: p.paid ? "Paid" : "Organic", ti: p.today.n ? p.today.i : null, tc: p.today.n ? p.today.c : null, ts: p.today.n ? p.today.s : null, i: s.i, c: s.c, ctr: s.i ? s.c / s.i : null, sp: s.s, cpc: s.c && s.s ? s.s / s.c : null, v: s.v, di: p.s && p.p && p.p.i ? (p.s.i - p.p.i) / p.p.i : null, latest: p.latest }; });
    function cellL(r, range, text) { if (r.p.na && range !== "today") { var x = el("span", "muted", "n/a"); x.title = r.p.na; return x; } return hl(text, A({ platform: ps(r.k), range: range })); }
    var todayCols = rk === "today" ? [] : [{ k: "ti", l: "Today impr", num: true, cell: function (r) { return hl(n0(r.ti), A({ platform: ps(r.k), range: "today" })); } }, { k: "tc", l: "Today clicks", num: true, cell: function (r) { return hl(n0(r.tc), A({ platform: ps(r.k), range: "today" })); } }, { k: "ts", l: "Today $", num: true, cell: function (r) { return hl(r.ts === null ? "—" : money(r.ts), A({ platform: ps(r.k), range: "today" })); } }];
    table($("plat"), {
      rows: rows, sort: { k: "sp", dir: "desc" }, selects: [{ l: "Type", k: "type", value: H.type === "Paid" || H.type === "Organic" ? H.type : "" }], search: false,
      cols: [
        { k: "k", l: "Platform", cls: "nw", cell: function (r) { var x = el("div"); add(x, hl(r.k, A({ platform: ps(r.k) }), "b")); if (r.p.note || r.p.na) x.appendChild(el("div", "muted", r.p.na || r.p.note)); return x; } },
        { k: "type", l: "Type" }
      ].concat(todayCols).concat([
        { k: "i", l: rl + " impr", num: true, cell: function (r) { return cellL(r, rk, n0(r.i)); } }, { k: "di", l: "vs prior", num: true, cell: function (r) { return r.di === null ? "—" : add(el("span"), el("span", r.di >= 0 ? "up" : "dn", (r.di >= 0 ? "▲" : "▼") + Math.abs(r.di * 100).toFixed(0) + "%")); } },
        { k: "c", l: rl + " clicks", num: true, cell: function (r) { return cellL(r, rk, n0(r.c)); } }, { k: "ctr", l: "CTR", num: true, cell: function (r) { return r.ctr === null ? "—" : (r.ctr * 100).toFixed(1) + "%"; } },
        { k: "sp", l: rl + " spend", num: true, cell: function (r) { return cellL(r, rk, r.type === "Paid" ? money(r.sp) : "—"); } }, { k: "cpc", l: "CPC", num: true, cell: function (r) { return r.cpc === null ? "—" : money(r.cpc); } },
        { k: "v", l: "Conv.", num: true },
        { k: "latest", l: "Data to", cls: "nw", cell: function (r) { var x = el("span"); add(x, fmtD(r.latest)); if (!r.latest || r.latest < addDays(t, -1)) x.appendChild(el("span", "stale-tag", "stale")); return x; } },
        { k: "rev", l: "Review", cls: "nw", get: function () { return ""; }, cell: function (r) { return reviewCell(A({ platform: ps(r.k) }), HL.platformLink(r.k, LINKS), r.k); } }
      ]), ref: function (r) { return "platform:" + r.k.replace(/[^A-Za-z0-9]+/g, "-"); }
    });
    var days = lastDays(SPAN()), sp = [], im = [];
    setTitle("chSpend", "Spend per day · last " + SPAN() + " days"); setTitle("chImpr", "Impressions per day · last " + SPAN() + " days"); setTitle("daily", "Daily rows · " + (rk === "today" ? "today" : "last " + RN() + " days"));
    keys.forEach(function (k, i) {
      var vs = {}, vi = {}; P[k].daily.forEach(function (r) { vs[r.date] = (vs[r.date] || 0) + (r.spend || 0); vi[r.date] = (vi[r.date] || 0) + (r.impressions || 0); });
      var c = COLORS[k] || PALETTE[i % PALETTE.length]; if (P[k].paid) sp.push({ name: k, color: c, vals: vs }); im.push({ name: k, color: c, vals: vi });
    });
    var dayHref = function (dd, name) { return HL.route("ads", { platform: ps(name), date: dd, range: rk }); };
    columns($("chSpend"), days, sp, { fmt: function (v) { return "$" + Math.round(v); }, empty: "No daily spend in the last " + SPAN() + " days.", href: dayHref });
    columns($("chImpr"), days, im, { empty: "No daily impressions in the last " + SPAN() + " days.", href: dayHref });
    table($("daily"), {
      rows: (d.ads || []).filter(function (r) { return r.window_days === 1 ? inWin(r.date, w) : r.date >= addDays(w.to, -2) && r.date <= w.to; }), sort: { k: "date", dir: "desc" }, selects: [{ l: "Platform", k: "platform" }, { l: "Window", get: function (r) { return r.window_days + "d"; } }],
      cols: [{ k: "date", l: "Day / window end", cls: "nw", cell: function (r) { return hl(fmtD(r.date) + (r.window_days > 1 ? " (" + r.window_days + "-day total)" : ""), HL.route("ads", { platform: ps(r.platform), date: r.date, range: rk })); } },
        { k: "platform", l: "Platform", cls: "nw", cell: function (r) { return hl(r.platform, A({ platform: ps(r.platform) })); } },
        { k: "campaign", l: "Campaign", cls: "nw", cell: function (r) { return hl(r.campaign, A({ platform: ps(r.platform), campaign: r.campaign })); } },
        { k: "impressions", l: "Impr", num: true }, { k: "clicks", l: "Clicks", num: true }, { k: "spend", l: "Spend", num: true, cell: function (r) { return r.spend === null ? "—" : money(r.spend); } }, { k: "conversions", l: "Conv.", num: true }, { k: "source", l: "Source", cls: "nw" },
        { k: "open", l: "Open", cls: "nw", get: function () { return ""; }, cell: function (r) { return ext(HL.campaignLink(r.platform, r.campaign, LINKS), "Open") || ""; } }],
      empty: rk === "today" ? "No rows for today yet (agents pull yesterday's numbers in the morning)." : "No rows in this range."
    });
    adsDetail(d, P, keys, t);
  };
  // Ads drill-down: #platform=google-ads | #date=YYYY-MM-DD | #type=Paid | &campaign=… ; the range comes from the range bar
  function adsDetail(d, P, keys, t) {
    if (!H.platform && !H.date && !H.campaign && !H.type) { hideDetail(); return; }
    var plat = H.platform ? HL.matchSlug(H.platform, keys) : null, rk = RK(), N = RN(), w = WIN(), oneDay = YMD.test(H.date || "");
    var from = oneDay ? H.date : w.from, to = oneDay ? H.date : w.to, label = oneDay ? fmtD(H.date) : rk === "today" ? "today" : "last " + N + " days";
    var names = keys.filter(function (k) { return (!plat || k === plat) && (!H.type || (H.type === "Paid") === P[k].paid); });
    var need = oneDay || N === 1 ? 1 : N - 1;
    var G = {};
    (d.ads || []).forEach(function (r) {
      if (names.indexOf(r.platform) < 0 || (H.campaign && r.campaign !== H.campaign)) return;
      var k = r.platform + "\u0001" + r.campaign, g = G[k] = G[k] || { platform: r.platform, campaign: r.campaign, daily: [], win: [], any: false };
      if (r.window_days === 1) { g.any = true; if (r.date >= from && r.date <= to) g.daily.push(r); }
      else if (!oneDay && r.window_days === N && r.date >= addDays(to, -2) && r.date <= to) g.win.push(r);
      else if (oneDay && r.window_days > 1 && r.date === H.date) g.win.push(r);
    });
    var sum = Object.keys(G).map(function (k) {
      var g = G[k], nd = {}, use = null, basis = "", ok = true;
      g.daily.forEach(function (r) { nd[r.date] = 1; }); var nDays = Object.keys(nd).length;
      if (nDays >= need) { use = g.daily; basis = nDays + " daily row" + (nDays > 1 ? "s" : ""); }
      else if (g.win.length) { use = g.win.sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 1); basis = use[0].window_days + "-day platform total to " + fmtD(use[0].date); }
      else { ok = false; basis = g.any ? (oneDay ? "no row for this day" : NA(nDays + " of " + N + " days in D1")) : label + ": n/a (platform gives window totals only)"; }
      var o = (use || []).reduce(function (s, r) { s.i += r.impressions || 0; s.c += r.clicks || 0; s.s += r.spend || 0; s.v += r.conversions || 0; return s; }, { i: 0, c: 0, s: 0, v: 0 });
      o.platform = g.platform; o.campaign = g.campaign; o.paid = P[g.platform] && P[g.platform].paid; o.basis = basis; o.ok = ok; o.build = !ok && g.any; return o;
    });
    var T = sum.reduce(function (s, r) { if (r.ok) { s.i += r.i; s.c += r.c; s.s += r.s; s.v += r.v; } return s; }, { i: 0, c: 0, s: 0, v: 0 });
    var build = sum.filter(function (r) { return r.build; }), left = sum.filter(function (r) { return !r.ok && !r.build; });
    var tv = function (v) { return build.length ? "n/a" : v; };
    var lk = plat ? HL.campaignLink(plat, H.campaign, LINKS) : null, close = { range: H.range };
    var A2 = function (p) { return "#" + HL.qs(merge(oneDay ? { date: H.date, range: H.range } : { range: H.range }, p)); };
    showDetail({
      title: (plat || (H.type ? H.type + " platforms" : "All platforms")) + (H.campaign ? " · " + H.campaign : "") + " · " + label, sub: from === to ? "" : fmtD(from) + " – " + fmtD(to), close: close,
      links: [lk ? ext(lk, "Open " + lk.label) : null, plat ? docTag(plat) : null],
      fields: [["Impressions", tv(n0(T.i))], ["Clicks", tv(n0(T.c))], ["CTR", tv(pct(T.c, T.i))], ["Spend", tv(money(T.s))], ["CPC", tv(T.c && T.s ? money(T.s / T.c) : "—")], ["Conversions", tv(n0(T.v))],
        ["Totals", build.length ? NA(build.map(function (r) { return r.platform; }).join(", ")) : left.length ? "leave out " + left.map(function (r) { return r.platform; }).join(", ") + " (no " + label + " numbers)" : ""]],
      table: { rows: sum, search: false, short: true, sort: { k: "s", dir: "desc" }, empty: "No rows for " + label + (plat ? " on " + plat : "") + " yet.",
        cols: [{ k: "platform", l: "Platform", cls: "nw", cell: function (r) { return hl(r.platform, A2({ platform: HL.slug(r.platform) })); } }, { k: "campaign", l: "Campaign", cls: "nw", cell: function (r) { return hl(r.campaign, A2({ platform: HL.slug(r.platform), campaign: r.campaign })); } },
          { k: "i", l: "Impr", num: true, cell: function (r) { return r.ok ? n0(r.i) : "n/a"; } }, { k: "c", l: "Clicks", num: true, cell: function (r) { return r.ok ? n0(r.c) : "n/a"; } }, { k: "ctr", l: "CTR", num: true, get: function (r) { return r.ok && r.i ? r.c / r.i : null; }, cell: function (r) { return r.ok ? pct(r.c, r.i) : "n/a"; } },
          { k: "s", l: "Spend", num: true, cell: function (r) { return !r.ok ? "n/a" : r.paid ? money(r.s) : "—"; } }, { k: "cpc", l: "CPC", num: true, get: function (r) { return r.ok && r.c && r.s ? r.s / r.c : null; }, cell: function (r) { return r.ok && r.c && r.s ? money(r.s / r.c) : "—"; } }, { k: "v", l: "Conv.", num: true, cell: function (r) { return r.ok ? n0(r.v) : "n/a"; } },
          { k: "basis", l: "Basis", cls: "ww" }, { k: "open", l: "Open", cls: "nw", get: function () { return ""; }, cell: function (r) { return reviewCell(A2({ platform: HL.slug(r.platform) }), HL.campaignLink(r.platform, r.campaign, LINKS), r.platform); } }] },
      ref: plat ? "platform:" + plat.replace(/[^A-Za-z0-9]+/g, "-") : null
    });
  }

  R.finance = function (d) {
    var f = d.finance || [], strip = clear($("kpis")), w = WIN(), rl = RL(), F = function (p) { return HL.route("finance", p); };
    rangeBar({ note: "drives “answered” counts; open questions always show in full" });
    var txn = f.filter(function (x) { return HL.financeKind(x) === "txn"; }), oth = f.filter(function (x) { return HL.financeKind(x) === "other"; });
    var needs = (d.needs || []).filter(finNeed).filter(function (n) { return n.status !== "done" || n.answered_at; });
    var otherRows = needsRows({ needs: needs, finance: oth });
    var open = function (list) { return list.filter(function (x) { return x.status === "open"; }).length; };
    var answered = f.concat(needs).filter(function (x) { return x.answered_at && inWin(ymdET(x.answered_at), w); }).length;
    kpi(strip, "Transaction questions", open(txn) + " open", txn.length + " total", { bad: open(txn) > 0, href: F({ group: "txn", range: H.range }) });
    kpi(strip, "Other finance questions", open(otherRows) + " open", "decisions and setup", { bad: open(otherRows) > 0, href: F({ group: "other", range: H.range }) });
    kpi(strip, "Answered · " + rl, String(answered), "by you, here on the hub");
    kpi(strip, "To post in QuickBooks", String((d.toPost || []).length), "answered, not booked yet", { scrollTo: "finPost" });
    kpi(strip, "Posted", String(f.filter(function (x) { return x.qbo === "posted"; }).length), "booked in QuickBooks (all time)", { href: F({ group: "txn", status: "done", range: H.range }) });
    var qb = HL.platformLink("QuickBooks", LINKS); kpi(strip, "QuickBooks", "Banking ↗", "bank feed and categories", { ext: qb });
    var g = H.group === "txn" || H.group === "other" ? H.group : "", one = H.q || "";
    var sec = function (id) { var n = $(id); return n && n.closest(".pn"); }, st = ["open", "new", "seen", "done", "auto-posted"].indexOf(H.status) >= 0 ? H.status : one ? "" : "open";
    // confidence chips (All / High / Med / Low): counts over what the status view shows; Low sorts first in both lists
    var cf = HL.confKey(H.conf), cHost = $("finConf"), byConf = function (x) { return HL.confMatch(x, cf); };
    if (cHost) { if (one) { clear(cHost); cHost.hidden = true; } else confBar(cHost, f.filter(function (x) { return (g ? HL.financeKind(x) === g : true) && HL.finStatusMatch(x, st); }), cf); }
    if (one) cf = "";
    // 1) transaction questions
    var tList = one ? txn.filter(function (x) { return x.id === one; }) : txn.filter(byConf), tHost = $("finTxn");
    setTitle("finTxn", "Transaction questions · " + open(txn) + " open"); setSub("finTxn", add(el("span"), "bank/card items: date, payee, amount, account · ", hl("only these", F({ group: "txn" }))));
    if (sec("finTxn")) sec("finTxn").hidden = g === "other" || (one && !tList.length);
    txnTable(tHost, tList, { full: true, status: st, empty: one ? "That item isn't a transaction question." : cf ? "No " + HL.confBadge({ confidence: cf }).label + " confidence transactions here." : "No transaction questions here." });
    if (one && tList.length) tHost.insertBefore(filterChip("Showing transaction " + one, F({ group: "txn" })), tHost.firstChild);
    // 2) other finance questions (not tied to one transaction)
    var oList = one ? otherRows.filter(function (r) { return r.id === one; }) : otherRows.filter(function (r) { return byConf(r.item); }), oHost = $("finOther");
    setTitle("finOther", "Other finance questions · " + open(otherRows) + " open"); setSub("finOther", add(el("span"), "decisions and setup not tied to one transaction · ", hl("only these", F({ group: "other" }))));
    if (sec("finOther")) sec("finOther").hidden = g === "txn" || (one && !oList.length);
    needsTable(oHost, oList, { empty: cf ? "No " + HL.confBadge({ confidence: cf }).label + " confidence questions here." : "No other finance questions right now. Finance adds them with kind 'other' (tools/hub_sync.md)." });
    if (g) { var c = merge(H, {}); delete c.group; delete c.q; var fb = $("finFilter"); if (fb) { clear(fb); fb.hidden = false; fb.appendChild(filterChip("Showing " + (g === "txn" ? "transaction questions" : "other finance questions") + " only", "#" + HL.qs(c))); } }
    else { var fb2 = $("finFilter"); if (fb2) { clear(fb2); fb2.hidden = true; } }
    var ph = $("finPost"); if (ph) table(ph, { rows: d.toPost || [], short: true, sort: { k: "q", dir: "asc" }, cols: [
      { k: "q", l: "Item", cls: "w", get: function (r) { return r.question; }, cell: function (r) { return add(el("div"), clip(String(r.question).replace(/ Note: [\s\S]*$/, "")), linkRow("fin:" + r.id, "")); } },
      { k: "a", l: "Your answer", cls: "ww", get: function (r) { return r.zain_answer || ""; } }, { k: "n", l: "How Finance books it", cls: "w", get: function (r) { return r.agent_note || ""; }, cell: function (r) { return clip(r.agent_note || ""); } }], empty: "Everything you answered is booked." });
    var ga = $("finAsk"); if (ga) { clear(ga).appendChild(commentBox("finance:general", "question", "Ask Finance anything (not tied to a row)")); }
  };

  // Drafts ready to send (Zain + Bilal). Opening marks it 'opened' (soft lock); the Hub sync marks 'sent' only after it finds the email in Gmail.
  function draftsPanel(host, list, leadsById) {
    clear(host);
    var live = list.filter(function (x) { return x.status === "ready" || x.status === "opened"; }), done = [];
    if (!live.length) { host.appendChild(el("div", "empty", "No drafts waiting. Sent emails show in each lead’s Activity.")); return; }
    var grid = el("div", "dr-grid dr-rows");
    live.concat(done).forEach(function (x) {
      var L = leadsById[x.lead_id] || {}, c = el("article", "dr dr-row" + (x.status === "sent" ? " sent" : ""));
      var st = x.status === "sent" ? "Sent by " + (x.sent_by || "?") + " · confirmed in Gmail " + fmtD(x.sent_at, true) : x.status === "discarded" ? "Discarded" : x.status === "opened" ? "Opened to send by " + x.opened_by + " · " + fmtD(x.opened_at, true) + " (not confirmed sent yet)" : "Ready to send";
      add(c, add(el("div", "dr-info"), add(el("div", "dr-h"), el("b", "", L.full_name || L.first_name || x.lead_id), el("span", "pill " + (x.status === "sent" ? "g-done" : x.status === "opened" ? "g-waiting" : "g-open"), x.status === "ready" ? "Ready" : x.status)),
        el("div", "dr-s", x.subject), el("div", "muted", "To " + x.to_addr + (x.cc_addr ? " · CC " + x.cc_addr : "") + (x.from_addr ? " · from " + x.from_addr : "")),
        x.label ? el("div", "dr-l", x.label) : null, el("div", "muted", st)));
      var pre = el("div", "dr-body", x.body_text); pre.hidden = true;
      var tog = btn("btn-s line", "Preview", function () { pre.hidden = !pre.hidden; tog.textContent = pre.hidden ? "Preview" : "Hide"; });
      var acts = el("div", "dr-a"); acts.appendChild(tog);
      if (x.status === "sent" && x.sent_by && x.sent_by !== "Zain" && x.gmail_url) acts.appendChild(el("span", "muted bad", "Your Gmail still has this draft: delete it there."));
      if ((x.status === "ready" || x.status === "opened") && x.gmail_url) {
        var msg = el("span", "st-msg");
        var go = btn("btn-s gold", "Open in my Gmail to send ↗", function () {
          var w = window.open("about:blank", "_blank");
          post("/api/hub/draftopen", { id: x.id }).then(function () { if (w) w.location = x.gmail_url; x.status = "opened"; x.opened_by = "Zain"; msg.textContent = "Opened. Send it in Gmail; the Hub confirms once it's sent."; })
            .catch(function (e) { if (w) w.close(); msg.className = "st-msg err-msg"; msg.textContent = e.message; });
        });
        add(acts, go, msg);
      }
      add(c, acts, pre); grid.appendChild(c);
    });
    host.appendChild(grid);
  }

  // Shared lead thread (Zain + Bilal + agents). kind 'shared' comments; POST /api/hub/thread.
  function threadBox(lead, list) {
    var box = el("div", "thread"), ul = el("ul", "th-list");
    var draw = function () { clear(ul); if (!list.length) ul.appendChild(el("li", "muted", "No messages yet.")); list.forEach(function (c) {
      var li = el("li"); add(li, el("div", "th-h", (c.author || "Zain") + " · " + fmtD(c.created_at, true)), lt("div", "th-b", c.body));
      if (c.agent_note) add(li, lt("div", "th-a", "Hub reply: " + c.agent_note)); else if (c.status === "new") add(li, el("div", "muted", "Waiting for the Hub to pick it up"));
      ul.appendChild(li); }); };
    var ta = el("textarea", "fld"); ta.rows = 2; ta.placeholder = "Message the thread (Bilal and the Hub see this)…"; ta.setAttribute("aria-label", "Message the thread");
    var msg = el("span", "st-msg"), b = btn("btn-s", "Send", function () {
      var v = ta.value.trim(); if (!v) return; b.disabled = true; msg.textContent = "Sending…";
      post("/api/hub/thread", { lead_id: String(lead.id), body: v }).then(function (j) { list.push(j.comment); ta.value = ""; draw(); msg.className = "st-msg ok-msg"; msg.textContent = "Sent ✓"; })
        .catch(function (e) { msg.className = "st-msg err-msg"; msg.textContent = "Not sent (" + e.message + ")"; }).then(function () { b.disabled = false; });
    });
    draw(); add(box, ul, ta, add(el("div", "th-f"), b, msg)); return box;
  }

  R.leads = function (d) {
    // Lead tracker (Zain 2026-12-14): name, open/closed, work needed, who handles it, Drive folder,
    // last contact, days waiting on them, last follow-up, and a Close / Reopen button.
    var L = d.leads || [], strip = clear($("kpis")), LR = function (p) { return HL.route("leads", p); };
    var DAY = 864e5, now = Date.now();
    var ms = function (v) { var t = v ? Date.parse(v) : NaN; return isNaN(t) ? null : t; };
    // calendar days in ET (yesterday 9 PM = 1 day ago, not "today")
    var calDays = function (t) { return Math.max(0, Math.round((Date.parse(ymdET(new Date(now).toISOString())) - Date.parse(ymdET(new Date(t).toISOString()))) / DAY)); };
    var daysSince = function (v) { var t = ms(v); return t === null ? null : calDays(t); };
    var lastContact = function (x) { var a = ms(x.last_in_at), o = ms(x.last_out_at); return a === null ? o : (o === null ? a : Math.max(a, o)); };
    // waiting on them = our last message is newer than theirs (or they never replied)
    var waitDays = function (x) { if (x.status === "reviewing" || x.status === "won") return null; var a = ms(x.last_in_at), o = ms(x.last_out_at); if (o === null || (a !== null && a >= o)) return null; return calDays(o); };
    var ballInOurCourt = function (x) { if (x.status === "reviewing") return true; var a = ms(x.last_in_at), o = ms(x.last_out_at); return a !== null && (o === null || a > o); };
    var isOpen = function (x) { return (x.state || "open") !== "closed"; };
    var nm = function (x) { return x.full_name || x.first_name || "(no name)"; };
    var dd = function (n) { return n === null ? "—" : n === 0 ? "today" : n + (n === 1 ? " day" : " days"); };
    var show = H.state === "closed" ? "closed" : H.state === "all" ? "all" : "open";
    var ITEMS = d.leadItems || [], EL = { draft: "Engagement letter drafted", sent: "Engagement letter sent · not signed", signed: "Engagement letter signed" };
    var KIND = { doc: "Docs needed", deliverable: "To deliver", deadline: "Deadline" };
    var workBox = function (x) {
      var its = ITEMS.filter(function (i) { return i.lead_id === x.id; }); if (!x.el_status && !x.el_url && !its.length) return "";
      var w = el("div", "cw-box"); if (x.el_status) w.appendChild(el("span", "pill " + (x.el_status === "signed" ? "g-done" : "g-pending"), EL[x.el_status] || x.el_status)); if (x.el_url) w.appendChild(link(x.el_url, " Open engagement letter" + (x.el_label ? " (" + x.el_label + ")" : "") + " ↗"));
      var ul = el("ul", "cw-list"); its.forEach(function (i) {
        var li = el("li", i.status === "done" ? "done" : ""), late = i.status === "open" && i.due && i.due < ymdET(new Date());
        var tick = btn("tick", i.status === "done" ? "✓" : "", function () { var ns = i.status === "done" ? "open" : "done"; tick.disabled = true; post("/api/hub/leaditem", { id: i.id, status: ns }).then(function () { i.status = ns; R.leads(d); }).catch(function (e) { tick.disabled = false; tick.title = e.message; }); });
        tick.title = i.status === "done" ? "Mark not done" : "Mark done"; tick.setAttribute("aria-label", tick.title);
        add(li, tick, el("span", "k", KIND[i.kind] || i.kind), lt("span", "", i.title), i.due ? el("span", late ? "due bad" : "due", (late ? "overdue · " : "") + fmtD(i.due)) : null, i.owner ? el("span", "muted", i.owner) : null, linkRow("item:" + i.id, ""));
        ul.appendChild(li); });
      w.appendChild(ul); return w;
    };
    var EVS = d.leadEvents || [];
    var actBox = function (x) {
      var ev = EVS.filter(function (e) { return e.lead_id === x.id; }); if (!ev.length) return "";
      var w = el("div", "act-box"), ul = el("ul", "act-list"), more = null;
      ev.forEach(function (e, i) { var li = el("li"); if (i >= 4) li.hidden = true; add(li, el("span", "act-t", fmtD(e.at, true)), el("b", "", e.who || ""), lt("span", "", e.what)); ul.appendChild(li); });
      w.appendChild(ul);
      if (ev.length > 4) { more = btn("btn-s line", "Show all " + ev.length, function () { [].forEach.call(ul.children, function (li) { li.hidden = false; }); more.remove(); }); w.appendChild(more); }
      return w;
    };
    var loopBtn = function (x) {
      var on = /(^|·)\s*bilal\s*($|·)/i.test(x.handler || "");
      var b2 = btn("btn-s" + (on ? " line" : ""), on ? "Remove Bilal" : "Loop in Bilal", function () {
        b2.disabled = true; post("/api/hub/loopin", { lead_id: String(x.id), on: !on }).then(function (j) { x.handler = j.handler; R.leads(d); }).catch(function (e) { b2.disabled = false; b2.textContent = "Not saved (" + e.message + ")"; });
      });
      b2.title = on ? "Bilal stops seeing this lead" : "Bilal sees this lead in his view and gets an email at the next Hub sync"; return b2;
    };
    var open = L.filter(isOpen), stale = open.filter(function (x) { var w = waitDays(x); return w !== null && w >= 2; }), ours = open.filter(ballInOurCourt);
    kpi(strip, "Open leads", String(open.length), (L.length - open.length) + " closed", { href: LR({ state: "open" }) });
    kpi(strip, "Waiting on them 2+ days", String(stale.length), "no reply since our last email", { href: LR({ state: "open" }) });
    kpi(strip, "Our move", String(ours.length), "they wrote last", { bad: ours.length > 0, href: LR({ state: "open" }) });
    kpi(strip, "Gmail", "Inbox ↗", "lead emails arrive here", { ext: HL.platformLink("Gmail", LINKS) });
    var rows = show === "all" ? L : L.filter(function (x) { return show === "closed" ? !isOpen(x) : isOpen(x); });
    var host = $("leads"), bar = el("div", "chips");
    [["open", "Open"], ["closed", "Closed"], ["all", "All"]].forEach(function (o) { var c = hl(o[1] + " (" + (o[0] === "all" ? L.length : o[0] === "open" ? open.length : L.length - open.length) + ")", LR({ state: o[0] }), "chip" + (show === o[0] ? " on" : "")); bar.appendChild(c); });
    var toggle = function (x) {
      var st = isOpen(x) ? "closed" : "open";
      var b2 = btn("btn-s" + (st === "closed" ? " line" : " gold"), st === "closed" ? "Close" : "Reopen", function () {
        b2.disabled = true; b2.textContent = "Saving…";
        post("/api/hub/status", { type: "leadstate", id: String(x.id), status: st }).then(function () { x.state = st; R.leads(d); })
          .catch(function (e) { b2.disabled = false; b2.textContent = "Not saved (" + e.message + ")"; });
      });
      return b2;
    };
    // One wide card per client (Zain 2026-12-26: "can this be more properly organized and clear? this is too compact"):
    // name + whose move, next step, buttons, then to-dos beside history, then the details.
    var leadCard = function (x) {
      var w = el("div", "ld"), t = lastContact(x), wd = waitDays(x), today = ymdET(new Date()), late = x.next_due && x.next_due < today;
      var move = !isOpen(x) ? ["Closed", "g-closed"] : ballInOurCourt(x) ? ["Our move", "g-ours"] : wd !== null ? ["Waiting on them · " + dd(wd), "g-waiting"] : x.status === "won" ? ["Client", "g-done"] : null;
      add(w, add(el("div", "ld-h"), add(el("div", "ld-n"), hl(nm(x), LR(merge(H, { lead: x.id })), "b"), el("div", "muted", [x.email, x.work || x.topic].filter(Boolean).join(" · "))), move ? el("span", "pill " + move[1], move[0]) : null));
      if (x.next_step) {
        var ls = String(x.next_step).split("\n").map(function (v) { return v.replace(/^-\s*/, "").trim(); }).filter(Boolean), nx = el("div", "ld-next"), ul = el("ul");
        add(nx, add(el("div", "ld-l"), "Next step", x.next_due ? el("span", late ? "due bad" : "due", (late ? "Overdue · " : "By ") + fmtD(x.next_due)) : null), lt("p", "", ls[0]));
        ls.slice(1).forEach(function (v) { ul.appendChild(lt("li", "", v)); }); if (ul.childNodes.length) nx.appendChild(ul); w.appendChild(nx);
      }
      var go = el("div", "ld-go"), dr = link(x.draft_url, "Open the draft ↗"); if (dr) { dr.className = "btn-a gold"; dr.title = (x.draft_label || "") + " · " + fmtD(x.draft_at, true); }
      [dr, link(HL.gmailSearch(x.email || x.first_name), "Emails ↗"), link(x.drive_url, "Drive folder ↗"), link(x.el_url, "Engagement letter" + (x.el_label ? " (" + x.el_label + ")" : "") + " ↗")].forEach(function (a) { if (a) { if (a !== dr) a.className = "btn-a"; go.appendChild(a); } });
      if (go.childNodes.length) w.appendChild(go);
      var todo = workBox(merge(x, { el_url: null, el_status: null })), hist = actBox(x), two = el("div", "ld-2");
      if (todo) add(two, add(el("section"), el("div", "ld-l", "To do"), todo)); if (hist) add(two, add(el("section"), el("div", "ld-l", "History"), hist));
      if (two.childNodes.length) w.appendChild(two);
      var f = el("dl", "ld-f"), fact = function (k, v) { add(f, add(el("div"), el("dt", "", k), add(el("dd"), v || "—"))); };
      fact("Stage", statusEdit("lead", x.id, x.status, function (v) { x.status = v; R.leads(d); }));
      fact("Last contact", t === null ? "—" : (ballInOurCourt(x) ? "They wrote " : "We wrote ") + fmtD(new Date(t).toISOString(), true));
      fact("Last follow-up", x.last_followup_at ? fmtD(x.last_followup_at, true) : "—"); fact("Handled by", x.handler);
      if (x.el_status) fact("Engagement letter", (EL[x.el_status] || x.el_status).replace("Engagement letter ", ""));
      w.appendChild(f); if (x.note) w.appendChild(lt("p", "ld-note", x.note));
      return add(w, add(el("div", "ld-act"), toggle(x), loopBtn(x)));
    };
    table(host, {
      render: leadCard,
      rows: rows, cards: true, sort: { k: "lc", dir: "desc" }, selects: [{ l: "Handler", k: "handler" }, { l: "Stage", k: "status" }],
      cols: [
        { k: "name", l: "Name", cls: "nw", card: "head", get: nm, cell: function (x) { var w = el("div"); add(w, hl(nm(x), LR(merge(H, { lead: x.id })), "b")); if (x.email) add(w, el("div", "muted", x.email)); return w; } },
        { k: "state", l: "Open / closed", cls: "nw", get: function (x) { return isOpen(x) ? "open" : "closed"; }, cell: function (x) { return add(el("div", "st-cell"), el("span", "pill " + (isOpen(x) ? "g-open" : "g-closed"), isOpen(x) ? "Open" : "Closed"), toggle(x)); } },
        { k: "work", l: "Work they need", cls: "ww", get: function (x) { return x.work || x.topic || ""; }, cell: function (x) { return clip(x.work || x.topic || ""); } },
        { k: "status", l: "Stage", cls: "nw", cell: function (x) { return statusCell("lead", x.id, x.status); } },
        { k: "draft_at", l: "Latest draft", cls: "nw", cell: function (x) { if (!x.draft_url) return "—"; var w = el("div"), a = link(x.draft_url, "Open draft ↗"); if (a) { a.className = "ext b"; add(w, a); } add(w, el("div", "muted", (x.draft_label ? x.draft_label + " · " : "") + fmtD(x.draft_at, true))); return w; } },
        { k: "next_due", l: "Next step", cls: "ww", cell: function (x) { if (!x.next_step) return "—"; var w = el("div"); add(w, el("div", "", x.next_step)); if (x.next_due) add(w, el("div", x.next_due < ymdET(new Date()) ? "muted bad" : "muted", "by " + fmtD(x.next_due))); return w; } },
        { k: "handler", l: "Handled by", cls: "nw" },
        { k: "lc", l: "Last communicated", cls: "nw", get: function (x) { return lastContact(x) || 0; }, cell: function (x) { var t = lastContact(x); if (t === null) return "—"; var w = el("div"), n = calDays(t); add(w, el("div", "", n === 0 ? "today" : n === 1 ? "yesterday" : dd(n) + " ago"), el("div", "muted", (ballInOurCourt(x) ? "they wrote · " : "we wrote · ") + fmtD(new Date(t).toISOString(), true))); return w; } },
        { k: "wd", l: "Days no response", cls: "nw", num: true, get: function (x) { var w = waitDays(x); return w === null ? -1 : w; }, cell: function (x) { var w = waitDays(x); if (w === null) return ballInOurCourt(x) ? el("span", "pill g-ours", "Our move") : "—"; return el("span", "wait-them", dd(w)); } },
        { k: "last_followup_at", l: "Last follow-up", cls: "nw", cell: function (x) { return x.last_followup_at ? fmtD(x.last_followup_at, true) : "—"; } },
        { k: "drive", l: "Drive folder", cls: "nw", get: function (x) { return x.drive_url ? 1 : 0; }, cell: function (x) { return link(x.drive_url, "Folder ↗") || "—"; } },
        { k: "cw", l: "Client work", cls: "ww", get: function () { return ""; }, cell: workBox },
        { k: "act", l: "Activity", cls: "ww", get: function () { return ""; }, cell: actBox },
        { k: "loop", l: "", card: "act", get: function () { return ""; }, cell: loopBtn },
        { k: "note", l: "Note", cls: "ww", cell: function (x) { return clip(x.note || ""); } },
        { k: "gm", l: "Email", cls: "nw", get: function () { return ""; }, cell: function (x) { return link(HL.gmailSearch(x.email || x.first_name), "Gmail ↗") || ""; } }
      ], ref: function (x) { return "lead:" + x.id; }, reply: { label: "Note", head: "Your note" }, empty: show === "closed" ? "No closed leads." : "No open leads."
    });
    host.insertBefore(bar, host.firstChild);
    var dh = $("drafts"), byId = {}; L.forEach(function (l) { byId[l.id] = l; }); if (dh) draftsPanel(dh, d.drafts || [], byId);
    var x = H.lead && L.filter(function (l) { return l.id === H.lead; })[0], close = merge(H, {}); delete close.lead;
    if (!H.lead) { hideDetail(); return; }
    if (!x) { showDetail({ title: "Lead not found", close: close }); return; }
    showDetail({ title: nm(x), sub: (x.email || "") + " · received " + fmtD(x.received_at, true), close: close,
      links: [link(x.draft_url, "Open latest draft ↗"), link(HL.gmailSearch(x.email || x.first_name), "Find in Gmail ↗"), link(x.drive_url, "Drive folder ↗"), link(x.el_url, "Engagement letter ↗"), docTag("Lead Engine")],
      fields: [["Open / closed", add(el("div", "st-cell"), el("span", "pill " + (isOpen(x) ? "g-open" : "g-closed"), isOpen(x) ? "Open" : "Closed"), toggle(x))], ["Work they need", x.work || x.topic], ["Stage", statusCell("lead", x.id, x.status)], ["Handled by", x.handler], ["Next step", x.next_step ? x.next_step + (x.next_due ? " (by " + fmtD(x.next_due) + ")" : "") : "—"],
        ["Thread with Bilal", /bilal/i.test(x.handler || "") ? threadBox(x, (d.comments || []).filter(function (c) { return c.kind === "shared" && c.item_ref === "lead:" + x.id; }).sort(function (a, b) { return a.id - b.id; })) : "Add \"Bilal\" to Handled by to share this lead with him"], ["Latest draft", x.draft_url ? (x.draft_label || "Draft") + " · " + fmtD(x.draft_at, true) : "No draft waiting"],
        ["Last message from them", x.last_in_at ? fmtD(x.last_in_at, true) : "—"], ["Last message from us", x.last_out_at ? fmtD(x.last_out_at, true) : "—"], ["Days no response", waitDays(x) === null ? "—" : dd(waitDays(x))],
        ["Last follow-up", x.last_followup_at ? fmtD(x.last_followup_at, true) : "—"], ["Source", x.source], ["Note", x.note], ["Updated", fmtD(x.updated_at, true)]],
      ref: "lead:" + x.id });
  };

  R.controls = function (d) {
    // Business health (Zain 2026-12-15: "build the hub for a small business ... with the proper things and controls set in place").
    // Scorecard with targets, weekly controls with evidence from the log, open issues, and who approves what.
    var DAY = 864e5, now = Date.now(), today = ymdET(new Date());
    var ms = function (v) { var t = v ? Date.parse(v) : NaN; return isNaN(t) ? null : t; };
    var L = d.leads || [], IT = d.leadItems || [], DL = d.deadlines || [], NE = (d.needs || []).filter(function (n) { return n.status === "open" || n.status === "new"; });
    var FO = d.financeOpen || [], DR = d.drafts || [], RUN = {}; (d.agentRuns || []).forEach(function (r) { RUN[r.agent] = r; });
    var open = L.filter(function (x) { return (x.state || "open") !== "closed"; });
    var onUs = open.filter(function (x) { var a = ms(x.last_in_at), o = ms(x.last_out_at); return a !== null && (o === null || a > o); });
    var onUsLate = onUs.filter(function (x) { return now - ms(x.last_in_at) > DAY; });
    var d30 = L.filter(function (x) { var t = ms(x.received_at); return t !== null && now - t <= 30 * DAY; });
    var won30 = d30.filter(function (x) { return x.status === "won" || x.el_status === "signed"; });
    var overItems = IT.filter(function (i) { return i.status === "open" && i.due && i.due < today; });
    var overDl = DL.filter(function (x) { return x.status === "open" && x.due && x.due < today; });
    var soon = IT.filter(function (i) { return i.status === "open" && i.due && i.due >= today && Date.parse(i.due) - Date.parse(today) <= 14 * DAY; }).length
      + DL.filter(function (x) { return x.status === "open" && x.due >= today && Date.parse(x.due) - Date.parse(today) <= 14 * DAY; }).length;
    var oldNeeds = NE.filter(function (n) { return now - ms(n.created_at) > 3 * DAY; });
    var noBilal = DR.filter(function (x) { return !/bilalmalik@mfa-advisory\.com/i.test(x.cc_addr || ""); });
    var ago = function (t) { if (t === null) return "never"; var h = (now - t) / 36e5; return h < 1 ? "under 1 h ago" : h < 48 ? Math.round(h) + " h ago" : Math.round(h / 24) + " days ago"; };
    var dot = function (ok) { return el("span", "pill " + (ok === null ? "g-pending" : ok ? "g-done" : "g-ours"), ok === null ? "No evidence" : ok ? "On track" : "Off track"); };

    // KPI strip
    var k = clear($("kpis"));
    kpi(k, "Open leads", open.length, onUs.length + " waiting on us", { bad: onUsLate.length > 0, scrollTo: "issues" });
    kpi(k, "New leads · 30 days", d30.length, won30.length + " signed");
    kpi(k, "Overdue", overItems.length + overDl.length, "client work + deadlines", { bad: overItems.length + overDl.length > 0, scrollTo: "issues" });
    kpi(k, "Decisions waiting on you", NE.length + FO.length, oldNeeds.length + " older than 3 days", { bad: oldNeeds.length > 0, href: "/hub/" });

    // Scorecard: measure, target, actual, status
    var conv = d30.length ? Math.round(100 * won30.length / d30.length) : null;
    var SC = [
      ["Sales", "New leads in the last 30 days", "8+", d30.length, d30.length >= 8],
      ["Sales", "Leads that became clients (30 days)", "25%+", conv === null ? "—" : conv + "%", conv === null ? null : conv >= 25],
      ["Clients", "Leads waiting on our reply over 1 day", "0", onUsLate.length, onUsLate.length === 0],
      ["Clients", "Overdue client work and deadlines", "0", overItems.length + overDl.length, overItems.length + overDl.length === 0],
      ["Clients", "Client deadlines in the next 14 days", "tracked", soon, true],
      ["Owner", "Decisions waiting on Zain over 3 days", "0", oldNeeds.length, oldNeeds.length === 0],
      ["Controls", "Drafts missing the Bilal CC", "0", noBilal.length, noBilal.length === 0]
    ];
    var t = el("table", "ctl-t"), th = el("thead"), hr = el("tr"); ["Area", "Measure", "Target", "Actual", "Status"].forEach(function (h) { hr.appendChild(el("th", "", h)); }); add(t, add(th, hr));
    var tb = el("tbody"); SC.forEach(function (r) { var tr = el("tr"); add(tr, el("td", "muted", r[0]), el("td", "", r[1]), el("td", "num", r[2]), el("td", "num b", String(r[3])), add(el("td"), dot(r[4]))); tb.appendChild(tr); }); t.appendChild(tb);
    add(clear($("score")), add(el("div", "tw"), t));

    // Weekly controls: evidence = latest log row from the owning agent
    var lastOf = function (names) { var best = null; names.forEach(function (n) { var r = RUN[n]; var v = r ? ms(r.last) : null; if (v !== null && (best === null || v > best)) best = v; }); return best; };
    var CT = [
      ["Lead inbox and bookings checked", "Hub keeper", "Every 4 h (7 AM–11 PM)", ["Hub keeper"], 10],
      ["Google Ads reviewed", "Ads", "Daily", ["Ads", "Ads analytics"], 1.5],
      ["Books updated in QuickBooks", "Finance", "Every 2 weeks", ["Finance"], 14],
      ["AI and search visibility checked", "Visibility agent", "Mon + Thu", ["AI-SEO", "Visibility"], 4],
      ["Social posts and comments", "Social", "Weekdays", ["Social", "Social comments", "Pinterest", "Reel studio"], 3],
      ["Site checks before every push", "Site", "Each change", ["Site", "Hub"], 7]
    ];
    var t2 = el("table", "ctl-t"), h2 = el("tr"); ["Control", "Owner", "How often", "Last evidence", "Status"].forEach(function (h) { h2.appendChild(el("th", "", h)); }); add(t2, add(el("thead"), h2));
    var b2 = el("tbody"), stale = [];
    CT.forEach(function (c) { var last = lastOf(c[3]); var ok = last === null ? null : (now - last) <= c[4] * DAY; if (ok !== true) stale.push(c); var tr = el("tr"); add(tr, el("td", "", c[0]), el("td", "muted", c[1]), el("td", "muted", c[2]), el("td", "", ago(last)), add(el("td"), dot(ok))); b2.appendChild(tr); });
    t2.appendChild(b2); add(clear($("ctl")), add(el("div", "tw"), t2));
    $("ctlSub").textContent = (CT.length - stale.length) + " of " + CT.length + " on track · evidence = the agent's last log entry";

    // Open issues: one line each, owner + next action
    var IS = [];
    onUsLate.forEach(function (x) { IS.push(["Reply to " + (x.full_name || x.first_name || "lead"), "Zain", "They wrote " + ago(ms(x.last_in_at)) + ". Draft is in Lead tracker.", "/hub/leads/"]); });
    overItems.forEach(function (i) { var x = L.filter(function (l) { return l.id === i.lead_id; })[0] || {}; IS.push(["Overdue: " + i.title, i.owner || "Zain", (x.full_name || x.first_name || "") + " · was due " + i.due, "/hub/leads/"]); });
    overDl.forEach(function (x) { IS.push(["Overdue deadline: " + x.title, x.owner || "Zain", "Was due " + x.due, "/hub/all/#type=deadline", linkRow("deadline:" + x.id, x.title)]); });
    oldNeeds.forEach(function (n) { IS.push(["Decision: " + n.title, "Zain", (n.agent || "Agent") + " asked " + ago(ms(n.created_at)), "/hub/", linkRow("need:" + n.id, n.title + "\n" + (n.detail || ""))]); });
    noBilal.forEach(function (x) { IS.push(["Add Bilal to CC: " + x.subject, "Hub", "Every client draft copies Bilal", "/hub/leads/", chipLinks([{ label: "Open draft", url: x.gmail_url }])]); });
    stale.forEach(function (c) { IS.push(["No recent evidence: " + c[0], c[1], "Expected " + c[2].toLowerCase() + ". Check the agent's last run.", "/hub/board/"]); });
    var host = clear($("issues"));
    if (!IS.length) host.appendChild(el("p", "muted pad", "Nothing off track."));
    else { var ul = el("ul", "iss-list"); IS.forEach(function (r) { var li = el("li"), a = el("a", "", r[0]); a.href = r[3]; add(li, add(el("div", "iss-h"), a, el("span", "iss-o", r[1])), el("div", "muted", r[2]), r[4]); ul.appendChild(li); }); host.appendChild(ul); }
    $("issuesSub").textContent = IS.length + " open · owner shown on the right";

    // Who approves what (standing rules)
    var DA = [
      ["Send any email to a client or lead", "Zain (Bilal for his leads)", "Agents draft only; CC Bilal; hello@ inquiries go from MFA Team"],
      ["Prices, quotes, discounts, engagement letters", "Zain", "Bilal agrees fee on tax work he handles"],
      ["Ad budgets, new campaigns, paid tools or subscriptions", "Zain", "Competitor-name negatives are pre-approved"],
      ["Public posts and comments", "Agents", "No prices, no banned words, never CPA; new claims need Zain"],
      ["Changes to client books (QuickBooks, Double)", "Zain", "Agents prepare and flag; Zain posts"],
      ["New accounts, logins, access, passwords", "Zain", "Agents never enter passwords or codes"],
      ["Deleting files", "Zain", "Agents move files to \"To be deleted by Zain\""],
      ["Upwork time entries", "Zain asks", "Agent logs only what Zain states"]
    ];
    var t3 = el("table", "ctl-t"), h3 = el("tr"); ["Action", "Approves", "Rule"].forEach(function (h) { h3.appendChild(el("th", "", h)); }); add(t3, add(el("thead"), h3));
    var b3 = el("tbody"); DA.forEach(function (r) { var tr = el("tr"); add(tr, el("td", "", r[0]), el("td", "b", r[1]), el("td", "muted", r[2])); b3.appendChild(tr); }); t3.appendChild(b3);
    add(clear($("dao")), add(el("div", "tw"), t3));
  };

  R.log = function () { pollLog($("log"), $("logAgent")); };

  // ---------- v3: Everything page (Zain 2026-11-20: "i dont see everything") ----------
  R.all = function (d) {
    var rows = [], t0 = today();
    function push(type, id, when, title, status, owner, note, href, ext, ref, action) {
      var shown = type === "deadline" && status === "open" && when && when < t0 ? "overdue" : status;
      rows.push({ type: type, id: id, when: when || "", title: String(title || "").replace(/\*\*/g, ""), status: status || "", shown: shown || "", grp: sgroup(type, shown), owner: owner || "", note: note || "", href: href, ext: ext, ref: ref, action: action || "" });
    }
    (d.deadlinesAll || []).forEach(function (r) { push("deadline", r.id, r.due, r.title, r.status, r.owner || r.area, r.note, HL.route("home"), r.link, "deadline:" + r.id, r.action); });
    (d.leadsAll || []).forEach(function (r) { push("lead", r.id, (r.received_at || "").slice(0, 10), (r.full_name || r.first_name || "Lead") + (r.topic ? " · " + r.topic : ""), r.state === "closed" ? "closed" : r.status, r.source, (r.note || "") + (r.reminder_at ? " · next: " + r.reminder_at : ""), HL.route("leads", { lead: r.id, range: "all" }), null, "lead:" + r.id); });
    (d.needsAll || []).forEach(function (r) { push("decision", r.id, (r.created_at || "").slice(0, 10), r.title, r.status === "new" || r.status === "seen" ? "done" : r.status, r.agent, r.agent_note || r.detail, HL.route("home"), null, "need:" + r.id); });
    (d.requests || []).forEach(function (r) { push("request", r.id, (r.created_at || "").slice(0, 10), r.body, r.status, r.area, r.agent_note, HL.route("board", { tab: "hub" }), null, "request:" + r.id); });
    (d.calNext || []).forEach(function (r) { push("post", r.id, r.date + (r.time ? " " + r.time : ""), r.title, r.status, r.platform, r.note, HL.route("calendar", { item: r.id }), r.link, r.id); });
    (d.agents || []).forEach(function (r) { var x = r.data || {}; push("agent", null, (r.updated_at || r.at || "").slice(0, 10), r.agent + (x.now ? " · " + x.now : ""), r.status, x.next_run, x.needs_zain || x.last_result, HL.route("board", { agent: r.agent }), null, "agent:" + r.agent); });
    (d.ideas || []).slice(0, 60).forEach(function (r) { push("idea", r.id, (r.at || "").slice(0, 10), r.title, r.status, r.agent, (r.data || {}).progress, HL.route("board"), null, r.id); });
    var hp = HL.parseHash(location.hash), q = new URLSearchParams(location.search).get("q") || "";
    var stWant = hp.status !== undefined ? hp.status : "active";
    var activeOf = function (r) { return r.grp !== "done" && r.grp !== "closed"; };
    var counts = {}; rows.filter(function (r) { return stWant !== "active" || activeOf(r); }).forEach(function (r) { counts[r.type] = (counts[r.type] || 0) + 1; });
    var bar = $("evBar"); clear(bar);
    var shownN = rows.filter(function (r) { return stWant !== "active" || activeOf(r); }).length;
    [["", "All", shownN]].concat(["deadline", "lead", "decision", "request", "post", "agent", "idea"].map(function (k) { return [k, k.charAt(0).toUpperCase() + k.slice(1) + "s", counts[k] || 0]; })).forEach(function (c) {
      var hh = {}; if (c[0]) hh.type = c[0]; if (hp.status !== undefined) hh.status = hp.status;
      var a = el("a", "ev-chip" + ((hp.type || "") === c[0] ? " on" : ""), c[1] + " "); a.href = "#" + HL.qs(hh); add(a, el("b", null, String(c[2]))); bar.appendChild(a);
    });
    var sub = $("evSub"); if (sub) sub.textContent = "“Do it” starts Claude on that item. Change a status right in the row (it saves at once). “Note” sends your update to the agents.";
    table($("ev"), {
      rows: rows, sort: { k: "when", dir: "asc" },
      selects: [{ k: "type", l: "Type", value: hp.type || "", match: true },
        { k: "grp", l: "Status", value: stWant, labels: SG_LABEL, match: function (r, want) { return want === "active" ? activeOf(r) : r.grp === want; } }],
      cols: [
        { k: "type", l: "Type", cell: function (r) { return el("span", "ev-t ev-" + r.type, r.type); } },
        { k: "when", l: "Date", cls: "nw" },
        { k: "title", l: "What", cls: "ww", cell: function (r) { return add(el("div"), hl(r.title, r.href), chipLinks((r.ext ? [{ label: "Open", url: r.ext }] : []).concat(/^(deadline|decision|request)$/.test(r.type) ? HL.itemLinks(LINKS, r.ref, r.type === "request" ? "" : r.title + "\n" + r.note) : []))); } },
        { k: "action", l: "Action", cls: "w", cell: function (r) { return r.type === "deadline" && r.grp !== "done" && r.grp !== "closed" ? actionCell(r.ref, r.owner, r.action) : el("span", "muted", "—"); } },
        { k: "grp", l: "Status", cls: "nw", get: function (r) { return r.grp; }, cell: function (r) {
          if (!EDIT_ST[r.type]) return gpill(r.type, r.shown);
          var w = el("div", "st-cell"), p = gpill(r.type, r.shown);
          add(w, p, statusEdit(r.type, r.id, r.status, function (v) { r.status = v; r.shown = v; r.grp = sgroup(r.type, v); var np = gpill(r.type, v); w.insertBefore(np, p); w.removeChild(p); p = np; }));
          return w; } },
        { k: "owner", l: "Who / where", cell: function (r) { return who(r.owner); } },
        { k: "note", l: "Notes", cls: "w", cell: function (r) { return r.note ? clip(r.note) : el("span", "muted", "—"); } }
      ],
      ref: function (r) { return r.ref; }, reply: { label: "Note", head: "Your note" },
      empty: stWant === "active" ? "Nothing active here. Pick “Status: all” to see done and closed items." : "Nothing here yet."
    });
    if (q) { var inp = $("ev").querySelector(".tb input[type=search]"); if (inp) { inp.value = q; inp.dispatchEvent(new Event("input")); } var hq = $("hubQ"); if (hq) hq.value = q; }
  };

  // ---------- Closed (Zain 2026-12-31: "keep it all in a closed section so if i want to see whats closed out i can look at that") ----------
  R.closed = function (d) {
    var NAMES = [["deadline", "Deadlines"], ["decision", "Decisions"], ["request", "Requests"], ["note", "Notes"], ["message", "Agent messages"], ["lead", "Leads"], ["lead task", "Lead tasks"], ["finance", "Finance"], ["post", "Posts"], ["idea", "Ideas"], ["agent", "Agents"]];
    var want = HL.parseHash(location.hash).type || "", rows = (d.closed || []).map(function (r) { return { type: r.type, id: r.id, at: r.at || "", title: String(r.title || "").replace(/\*\*/g, ""), status: r.status || "", who: r.who || "", note: r.note || "" }; }), n = {};
    rows.forEach(function (r) { n[r.type] = (n[r.type] || 0) + 1; });
    var bar = clear($("clBar"));
    [["", "All"]].concat(NAMES).forEach(function (x) {
      if (x[0] && !n[x[0]]) return;
      var a = el("a", "ev-chip" + (want === x[0] ? " on" : ""), x[1] + " "); a.href = "#" + HL.qs(x[0] ? { type: x[0] } : {}); add(a, el("b", null, String(x[0] ? n[x[0]] : rows.length))); bar.appendChild(a);
    });
    var REOPEN = { deadline: 1, decision: 1, request: 1, idea: 1 };
    table($("cl"), {
      rows: want ? rows.filter(function (r) { return r.type === want; }) : rows, sort: { k: "at", dir: "desc" },
      cols: [
        { k: "at", l: "Date", cls: "nw", cell: function (r) { return fmtD(r.at); } },
        { k: "type", l: "Type", cls: "nw", cell: function (r) { return el("span", "ev-t ev-" + r.type.replace(/ /g, "-"), r.type); } },
        { k: "title", l: "What", cls: "ww", cell: function (r) { return clip(r.title); } },
        { k: "status", l: "Status", cls: "nw", cell: function (r) { return add(el("div", "st-cell"), gpill(r.type, r.status), REOPEN[r.type] ? statusEdit(r.type, r.id, r.status, function (v) { r.status = v; }) : null); } },
        { k: "who", l: "Who / where", cell: function (r) { return who(r.who); } },
        { k: "note", l: "Notes", cls: "w", cell: function (r) { return r.note && r.note !== r.title ? clip(r.note) : el("span", "muted", "—"); } }
      ], empty: "Nothing closed yet."
    });
  };

  // ---------- Swanson clients (Zain 2026-12-25: "the chat just keeps going on ... i cant tell whats going on without scrolling") ----------
  // Data: GET /api/hub/swanson (parsed from Swanson Admin's daily reports). Zain only.
  var SW_ST = { overdue: ["Overdue", "g-overdue"], "needs you": ["Needs you", "g-ours"], blocked: ["Blocked", "g-blocked"], "due soon": ["Due soon", "g-in_progress"], quiet: ["Quiet", "g-closed"] };
  var SW_MS = { "new": ["Sent", "g-open"], seen: ["Picked up", "g-in_progress"], in_progress: ["In progress", "g-in_progress"], "part answered": ["Partly answered", "g-in_progress"], answered: ["Answered", "g-done"], done: ["Done", "g-done"], handled: ["Done", "g-done"], received: ["From Swanson", "g-in_progress"] };
  R.swanson = function (d) {
    var C = {}, OPEN = {}, ORD = ["overdue", "needs you", "blocked", "due soon", "quiet"];
    (d.clients || []).forEach(function (c) { C[c.key] = c; });
    var names = function (ks) { return ks.map(function (k) { return C[k] ? C[k].name : k; }).join(" + "); };
    var tag = function (p) { return el("span", "pill " + p[1], p[0]); };
    var isOpen = function (w) { return !(w.answer && w.answer.fresh); };
    var bullets = function (list) { var ul = el("ul", "sw-pts"); list.forEach(function (t) { ul.appendChild(lt("li", "", t)); }); return ul; };
    function send(p, keep) {
      return post("/api/hub/swanson", p, keep).then(function (j) { d.messages.unshift(j.message); kpis(); return j; });
    }
    var TABS = [["clients", "Clients", ["swClients"]], ["needs", "Needs you", ["swNeeds"]], ["drafts", "Drafts", ["swDrafts"]], ["dates", "Deadlines", ["swDue", "swBlocked"]], ["messages", "Send a message", ["swForm"]], ["reports", "Daily reports", ["swReports"]]];
    var TAB = TABS.some(function (x) { return x[0] === H.tab; }) ? H.tab : "clients";
    function kpis() {
      var W = (d.waiting || []).filter(isOpen).length, late = (d.deadlines || []).filter(function (x) { return x.late; }).length, open = (d.messages || []).filter(function (m) { return m.from !== "Swanson Admin" && /^(new|seen|in_progress|part answered)$/.test(m.status); }).length;
      var nd = (d.drafts || []).filter(function (x) { return x.current && !x.sent; }).length, n = { needs: W ? String(W) : "", drafts: nd ? nd + " ready" : "", dates: late ? late + " late" : "", messages: open ? open + " open" : "" }, h = clear($("swTabs"));
      TABS.forEach(function (x) {
        var a = hl(x[1], "#" + HL.qs({ tab: x[0] }), "sw-tab" + (TAB === x[0] ? " on" : "")); a.setAttribute("role", "tab"); a.setAttribute("aria-selected", String(TAB === x[0]));
        if (n[x[0]]) a.appendChild(el("em", /^(messages|drafts)$/.test(x[0]) ? "" : "hot", n[x[0]])); h.appendChild(a);
        x[2].forEach(function (id) { var s = $(id).closest(".pn"); if (s) s.hidden = TAB !== x[0]; });
      });
      var old = !d.asOf || Date.now() - Date.parse(d.asOf) > 30 * 3600e3, t = $("swAsOf");
      if (t) { t.className = "sub" + (old ? " bad" : ""); t.textContent = d.asOf ? "Swanson Admin's report of " + fmtD(d.asOf, true) + " ET" + (old ? ". It is over a day old." : ". A new one comes every night, about 10:50 PM.") : "No report yet."; }
    }
    // message box; client fixed when it sits inside a client row
    function form(client, onSent) {
      var box = el("div", "cbox sw-form"), ta = el("textarea", "fld"), row = el("div", "row-acts"), cs = null, msg = el("span", ""), type = "question";
      var kinds = el("div", "chips"); kinds.setAttribute("role", "group"); kinds.setAttribute("aria-label", "Message type");
      [["question", "Question"], ["task", "Task"], ["comment", "Comment"]].forEach(function (x) { var b = btn("chip" + (x[0] === type ? " on" : ""), x[1], function () { type = x[0]; [].forEach.call(kinds.children, function (c) { c.classList.toggle("on", c === b); c.setAttribute("aria-pressed", String(c === b)); }); }); b.setAttribute("aria-pressed", String(x[0] === type)); kinds.appendChild(b); });
      if (!client) { cs = el("select", "fld"); cs.setAttribute("aria-label", "Client"); cs.appendChild(new Option("No specific client", "")); d.clients.forEach(function (c) { cs.appendChild(new Option(c.name, c.key)); }); }
      var to = el("select", "fld"); to.setAttribute("aria-label", "Send to"); to.appendChild(new Option("To Swanson Admin and OPS", "swanson")); to.appendChild(new Option("To MFA Hub", "hub")); to.value = "swanson";
      ta.rows = 3; ta.maxLength = 4000; ta.placeholder = client ? "Message about " + client.name : "What do you want to ask, assign or say?"; ta.setAttribute("aria-label", "Message");
      var b = btn("btn-s gold", "Send", function () {
        var v = ta.value.trim(); if (!v) { msg.className = "err-msg"; msg.textContent = "Write the message first."; return; }
        b.disabled = true; msg.className = "muted"; msg.textContent = "Sending…";
        send({ to: to.value, type: type, client: client ? client.key : cs.value, body: v }).then(function () { ta.value = ""; msg.className = "ok-msg"; msg.textContent = "Sent ✓"; if (onSent) onSent(); })
          .catch(function (e) { msg.className = "err-msg"; msg.textContent = "Not sent (" + e.message + ")"; }).then(function () { b.disabled = false; });
      });
      add(row, cs, to, b, msg); add(box, kinds, ta, row); return box;
    }
    function due(x) { return add(el("span", "sw-when" + (x.late ? " bad" : "")), x.late ? "Late · " + (x.eff ? fmtD(x.eff) : "no date") : x.when || (x.eff ? fmtD(x.eff) : "")); }
    function clients() {
      var h = clear($("swClients")), list = (d.clients || []).slice().sort(function (a, b) { return ORD.indexOf(a.status) - ORD.indexOf(b.status) || a.order - b.order; });
      var quiet = list.filter(function (c) { return c.status === "quiet"; }), qd = el("details", "sw-old sw-q"); qd.appendChild(el("summary", "", "Quiet, nothing due (" + quiet.length + ")"));
      list.forEach(function (c) {
        var item = el("article", "sw-c"), last = c.history[0], head = el("button", "sw-h"), body = el("div", "sw-b"); head.type = "button"; body.hidden = true;
        var lt = (d.deadlines || []).filter(function (x) { return x.late && x.clients.indexOf(c.key) >= 0; })[0];
        var facts = [c.needs ? c.needs + " for you" : "", lt ? "Late: " + lt.text : c.next ? "Next: " + c.next.text + " · " + c.next.when : ""].filter(Boolean).join(" · ");
        add(head, tag(SW_ST[c.status]), el("b", "", c.name), add(el("span", "sw-l"), el("span", "sw-day", last ? fmtD(last.day) : ""), last ? last.points[0] : "No news yet"), el("span", "sw-f", facts || (c.quietToday ? "No change in the last report" : "")));
        head.setAttribute("aria-expanded", "false");
        var draw = function () {
          clear(body); var w = (d.waiting || []).filter(function (x) { return x.clients.indexOf(c.key) >= 0; }), dl = (d.deadlines || []).filter(function (x) { return x.clients.indexOf(c.key) >= 0; }), bl = (d.blocked || []).filter(function (x) { return x.clients.indexOf(c.key) >= 0; });
          var sec = function (t, n) { return add(el("div", "sw-s"), el("h3", "", t), n); };
          var left = el("div", "sw-col"), right = el("div", "sw-col"); add(left, chipLinks(c.links));
          if (last) add(left, sec("Latest · " + fmtD(last.day), bullets(last.points)));
          if (c.history.length > 1) { var de = el("details", "sw-old"); de.appendChild(el("summary", "", "Earlier updates (" + (c.history.length - 1) + ")")); c.history.slice(1).forEach(function (x) { de.appendChild(sec(fmtD(x.day), bullets(x.points))); }); left.appendChild(de); }
          if (w.length) { var wl = el("div"); w.forEach(function (x) { wl.appendChild(need(x)); }); add(right, sec("Needs you", wl)); }
          if (dl.length) { var ul = el("ul", "sw-pts"); dl.forEach(function (x) { ul.appendChild(add(el("li"), due(x), " " + x.text, chipLinks(x.links))); }); add(right, sec("Deadlines", ul)); }
          if (bl.length) add(right, sec("Blocked", bullets(bl.map(function (x) { return x.text; }))));
          add(right, sec("Message about this client", form(c)));
          add(body, left, right);
        };
        var set = function (on) { body.hidden = !on; OPEN[c.key] = on; head.setAttribute("aria-expanded", String(on)); item.classList.toggle("on", on); if (on) draw(); };
        head.addEventListener("click", function () { set(body.hidden); });
        add(item, head, body); (c.status === "quiet" ? qd : h).appendChild(item); if (OPEN[c.key] || H.client === c.key) { set(true); if (c.status === "quiet") qd.open = true; }
      });
      if (quiet.length) h.appendChild(qd);
    }
    // ---- draft window: edit, copy, mark as sent. Nothing is sent from here; Zain pastes it into Teams, Outlook, Missive or Double.
    var DR = {}; (d.drafts || []).forEach(function (x) { DR[x.id] = x; });
    var PICK = /\[pick an option above\]/; (d.drafts || []).forEach(function (x) { x.body = String(x.body).replace("{{PICK}}", "[pick an option above]"); });
    function copyText(v, ta) {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(v).catch(function () { return old(); });
      return Promise.resolve().then(old);
      function old() { ta.focus(); ta.select(); if (!document.execCommand("copy")) throw new Error("copy blocked"); }
    }
    function openDraft(x, w) {
      var dlg = el("dialog", "sw-dlg"), box = el("div", "sw-dw"), tpl = x.edited || x.body, pick = null, msg = el("span", "st-msg");
      dlg.setAttribute("aria-label", "Draft message");
      var close = function () { if (dlg.close) dlg.close(); if (dlg.parentNode) dlg.parentNode.removeChild(dlg); };
      var ta = el("textarea", "fld"); ta.setAttribute("aria-label", "Message"); ta.value = tpl;
      var cp = btn("btn-s gold", "Copy message", function () { copyText(ta.value, ta).then(function () { say("Message copied ✓"); }, function () { ta.focus(); ta.select(); say("Couldn't copy. The text is selected, so press Ctrl+C.", true); }); });
      function say(t, bad) { msg.className = "st-msg " + (bad ? "err-msg" : "ok-msg"); msg.textContent = t; }
      function gate() { var need = PICK.test(ta.value); cp.disabled = sent.disabled = need; if (need) { msg.className = "st-msg muted"; msg.textContent = "Pick an option above first."; } else if (/^Pick an/.test(msg.textContent)) msg.textContent = ""; }
      function line(l, v) { if (!v) return null; var h = el("input"); h.type = "text"; h.value = v; h.readOnly = true; h.className = "fld"; h.setAttribute("aria-label", l); return add(el("div", "sw-dl"), el("span", "", l), h, btn("btn-s line", "Copy", function () { copyText(v, h).then(function () { say(l + " copied ✓"); }, function () { say("Couldn't copy the " + l.toLowerCase() + ".", true); }); })); }
      var sent = btn("btn-s", "I sent it", function () {
        close(); var old = w && w.answer, note = "Sent by me" + (x.to ? " to " + x.to : "") + (pick ? ". I chose: " + pick.l : "") + ".";
        x.sent = true; if (w) w.answer = { body: note, ts: new Date().toISOString(), fresh: true }; kpis(); refresh(); drafts();
        var undo = function () { x.sent = false; if (w) w.answer = old; kpis(); refresh(); drafts(); };
        toast("Marked as sent. Telling Swanson Admin.", { secs: 5, onUndo: undo, onGo: function (keep) {
          send({ to: "swanson", type: "decision", client: x.clients.length === 1 ? x.clients[0] : "", subject: (w ? w.text : x.subject || "Draft message").slice(0, 280), body: note, draft: x.id }, keep).catch(function (e) { undo(); toast("Not saved (" + e.message + "). Try again.", { secs: 6 }); });
        } });
      });
      add(box, add(el("div", "sw-dh"), el("h3", "", w ? w.text : x.subject || "Draft message"), btn("btn-s line", "Close", close)));
      add(box, el("p", "muted", [names(x.clients), x.via ? "Send in " + x.via : ""].filter(Boolean).join(" · ")));
      add(box, chipLinks(x.links));
      if (x.check) add(box, add(el("div", "sw-chk"), el("b", "", "Check first: "), x.check));
      add(box, line("To", x.to), line("Subject", x.subject));
      if (x.options.length && PICK.test(x.body)) {
        var ch = el("div", "chips"); x.options.forEach(function (o) { var b = btn("chip", o.l, function () {
          ta.value = pick && ta.value.indexOf(pick.t) >= 0 ? ta.value.split(pick.t).join(o.t) : PICK.test(ta.value) ? ta.value.replace(PICK, function () { return o.t; }) : x.body.replace(PICK, function () { return o.t; });
          pick = o; x.edited = ta.value; [].forEach.call(ch.children, function (c) { c.classList.toggle("on", c === b); c.setAttribute("aria-pressed", String(c === b)); }); gate(); size();
        }); b.setAttribute("aria-pressed", "false"); if (x.edited && x.picked === o.l) { b.classList.add("on"); pick = o; } ch.appendChild(b); });
        ch.addEventListener("click", function () { x.picked = pick && pick.l; }); add(box, ch);
      }
      var size = function () { ta.style.height = "auto"; ta.style.height = Math.min(Math.max(ta.scrollHeight + 4, 130), Math.round(innerHeight * 0.46)) + "px"; };
      ta.addEventListener("input", function () { x.edited = ta.value; gate(); size(); });
      add(box, ta, add(el("div", "sw-df"), cp, sent, msg), el("p", "sw-src muted", "Drafted by " + (x.source || "MFA Hub") + ", " + fmtD(x.at) + ". Nothing is sent from here. Paste it where you send it, then tap “I sent it”."));
      dlg.appendChild(box); dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); }); dlg.addEventListener("cancel", function () { setTimeout(close, 0); });
      document.body.appendChild(dlg); if (dlg.showModal) dlg.showModal(); gate(); size();
    }
    // one "needs you" item: what it is in plain words, one-tap answers that fit it, and its draft. Answers wait 5 seconds so they can be undone.
    function need(w) {
      var n = el("div", "sw-n"), msg = el("span", "st-msg"), x = w.draft && DR[w.draft];
      function draw() {
        clear(n); n.appendChild(el("div", "sw-t", w.text));
        if (w.explain) n.appendChild(lt("div", "sw-ex", w.explain));
        add(n, chipLinks(w.links));
        if (w.since) n.appendChild(el("div", "muted sw-age", "On your list since at least " + fmtD(w.since)));
        if (w.answer) n.appendChild(el("div", "note", (w.answer.asked ? "You asked " : "You answered ") + fmtD(w.answer.ts, true) + ": " + w.answer.body + (w.answer.fresh ? "" : w.answer.asked ? (w.answer.reply ? "" : " (no reply yet)") : " (still listed in the newest report)")));
        if (w.answer && w.answer.reply) n.appendChild(add(el("details", "sw-old sw-rp"), el("summary", "", "Read the reply"), lt("div", "sw-re sw-x", w.answer.reply)));
        if (!isOpen(w)) return;
        var inp = el("input"); inp.type = "text"; inp.maxLength = 2000; inp.placeholder = "Your answer…"; inp.setAttribute("aria-label", "Your answer"); inp.className = "fld";
        var go = function (v) {
          var q = /\?|\b(more|need) (context|info|detail|explanation)|\bwhat(?:'s| is| are| does)\b|\bexplain\b|\bnot sure\b|\bdon'?t (know|understand)\b/i.test(v);
          var old = w.answer; w.answer = { body: v, ts: new Date().toISOString(), fresh: !q, asked: q }; kpis(); refresh();
          toast("Sending to Swanson Admin: " + v, { secs: 5, onUndo: function () { w.answer = old; kpis(); refresh(); }, onGo: function (keep) {
            send({ to: "swanson", type: "decision", client: w.clients.length === 1 ? w.clients[0] : "", subject: w.text.slice(0, 280), body: v }, keep).catch(function (e) { w.answer = old; kpis(); refresh(); toast("Not sent (" + e.message + "). Try again.", { secs: 6 }); });
          } });
        };
        var ch = el("div", "chips"), wr = el("div", "sw-a"); wr.hidden = true;
        if (x && !x.sent) ch.appendChild(btn("chip on sw-open", "Open draft", function () { openDraft(x, w); }));
        (w.choices && w.choices.length ? w.choices : x ? ["Done", "Hold for now"] : ["Done", "Yes, go ahead", "Hold for now"]).forEach(function (s) { ch.appendChild(btn("chip", s, function () { go(s); })); });
        var ot = btn("chip ghost", "Reply", function () { wr.hidden = !wr.hidden; ot.setAttribute("aria-expanded", String(!wr.hidden)); if (!wr.hidden) inp.focus(); }); ot.setAttribute("aria-expanded", "false"); ch.appendChild(ot);
        if (!x) { var ask = btn("chip ghost", w.asked ? "Draft asked for ✓" : "Ask for a draft", function () {
          ask.disabled = true; send({ to: "hub", type: "task", client: w.clients.length === 1 ? w.clients[0] : "", body: "Write a ready-to-copy draft for this Swanson item and add it to the hub: " + w.text }).then(function () { w.asked = true; ask.textContent = "Draft asked for ✓"; }).catch(function (e) { ask.disabled = false; ask.textContent = "Not sent, try again"; ask.title = e.message; });
        }); ask.disabled = !!w.asked; ch.appendChild(ask); }
        var sb = btn("btn-s", "Send", function () { var v = inp.value.trim(); if (v) go(v); else { msg.className = "st-msg err-msg"; msg.textContent = "Write an answer first."; } });
        inp.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); sb.click(); } });
        add(n, ch, add(wr, inp, sb, msg));
      }
      draw(); return n;
    }
    function drafts() {
      var h = clear($("swDrafts")), L = (d.drafts || []).filter(function (x) { return !x.sent; }), cur = L.filter(function (x) { return x.current; }), old = L.filter(function (x) { return !x.current; });
      var row = function (x) {
        var w = (d.waiting || []).filter(function (y) { return y.draft === x.id; })[0];
        return add(el("div", "sw-r sw-dr"), add(el("div"), el("div", "sw-t", x.subject || (w && w.text) || "Message"), el("div", "muted", [names(x.clients), x.to ? "To " + x.to : "", x.via].filter(Boolean).join(" · "))), btn("btn-s gold", "Open", function () { openDraft(x, w || null); }));
      };
      if (!cur.length) h.appendChild(el("div", "empty", "No drafts are waiting to be sent."));
      cur.forEach(function (x) { h.appendChild(row(x)); });
      if (old.length) { var de = el("details", "sw-old pad"); de.appendChild(el("summary", "", "Older, no longer in the newest report (" + old.length + ")")); old.forEach(function (x) { de.appendChild(row(x)); }); h.appendChild(de); }
    }
    var GO = {}; // which client groups are open
    function needs() {
      var h = clear($("swNeeds")), W = d.waiting || [], o = W.filter(isOpen), a = W.filter(function (x) { return !isOpen(x); });
      if (!o.length) h.appendChild(el("div", "empty", "Nothing is waiting on you in the last report."));
      var G = {}, order = []; o.forEach(function (w) { var k = w.clients.join("+"); if (!G[k]) { G[k] = []; order.push(k); } G[k].push(w); });
      var near = function (k) { var l = (d.deadlines || []).filter(function (x) { return x.eff && x.clients.some(function (c) { return k.split("+").indexOf(c) >= 0; }); }); return l.filter(function (x) { return !x.late; })[0] || l[0] || null; };
      var lateN = function (k) { return (d.deadlines || []).some(function (x) { return x.late && x.clients.some(function (c) { return k.split("+").indexOf(c) >= 0; }); }) ? 0 : 1; };
      order.sort(function (a, b) { var x = near(a), y = near(b); return (a === "team") - (b === "team") || lateN(a) - lateN(b) || String(x ? x.eff : "9").localeCompare(String(y ? y.eff : "9")); });
      order.forEach(function (k, i) { var g = el("details", "sw-g"), nx = near(k); g.open = GO[k] === undefined ? i < 5 : GO[k]; g.addEventListener("toggle", function () { GO[k] = g.open; });
        g.appendChild(add(el("summary"), el("b", "", names(k.split("+"))), el("span", "sw-cnt", String(G[k].length)), lateN(k) ? null : tag(["Late", "g-overdue"]), nx && !nx.late ? el("span", "muted", "Next date: " + (nx.when || fmtD(nx.eff))) : null)); G[k].forEach(function (w) { g.appendChild(need(w)); }); h.appendChild(g); });
      if (a.length) { var de = el("details", "sw-old pad"); de.appendChild(el("summary", "", "Answered since the last report (" + a.length + ")")); a.forEach(function (w) { de.appendChild(need(w)); }); h.appendChild(de); }
    }
    function lists() {
      var h = clear($("swDue")), b = clear($("swBlocked"));
      (d.deadlines || []).forEach(function (x) { h.appendChild(add(el("div", "sw-r"), due(x), add(el("div"), lt("div", "", x.text), el("div", "muted", names(x.clients)), chipLinks(x.links)))); });
      if (!h.childNodes.length) h.appendChild(el("div", "empty", "No deadlines in the last report."));
      (d.blocked || []).forEach(function (x) { b.appendChild(add(el("div", "sw-r one"), add(el("div"), lt("div", "", x.text), el("div", "muted", names(x.clients)), chipLinks(x.links)))); });
      if (!b.childNodes.length) b.appendChild(el("div", "empty", "Nothing blocked."));
    }
    function reports() {
      var h = clear($("swReports")); (d.reports || []).forEach(function (r) { var de = el("details", "sw-rep"); add(de, el("summary", "", fmtD(r.day) + " report"), lt("div", "sw-x", r.body)); h.appendChild(de); });
      if (!h.childNodes.length) h.appendChild(el("div", "empty", "No reports yet."));
    }
    function refresh() { needs(); clients(); }
    var note = $("swNote"); if (note) { clear(note); note.hidden = d.parsedOk !== false; if (d.parsedOk === false) note.appendChild(el("div", "empty", "The newest report came in a layout this page couldn't sort. Read it in full under Daily reports.")); }
    kpis(); refresh(); lists(); drafts(); clear($("swForm")).appendChild(form(null)); reports();
  };

  // ---------- Team talk (Dec 29, 2026): Claude, Gemini, OPS and the other agents in one conversation ----------
  // Part of the Team page. Data: GET /api/hub/team. Zain only.
  var TT = null;
  // ---------- Live team view (Zain 2026-12-31: map of who talks to whom; then "more animated, nicer, firm branded ... innovative and futuristic") ----------
  // One stage: agents are placed around MFA Admin, lines are message pairs, and every moving dot is a real message from the last 14 days.
  // A new agent card in board_items shows up by itself: in data.group, or under "New agents".
  var MAPG = { Leads: "Clients", "Lead Engine": "Clients", Freelance: "Clients", Finance: "Money", TaxSavings: "Money", Compliance: "Money", Social: "Marketing and sales", Blog: "Marketing and sales", Pinterest: "Marketing and sales", Ads: "Marketing and sales", Store: "Marketing and sales", Site: "Website and growth", "AI citations": "Website and growth", "State guides": "Website and growth", Growth: "Website and growth" };
  var MAPN = { "mfa admin": "Hub", hub: "Hub", "hub inbox": "Hub", "hub runner": "Hub", cfo: "Hub", "stuck-item sweep": "Hub", "swanson admin": "OPS", "reel studio": "Social", "trial reels": "Social", "price check": "Site", "tax savings": "TaxSavings", "lead handler": "Leads", "lead engine": "Lead Engine" };
  var TVI = { Gemini: "M3 7h6l2 2h10v10H3z", OPS: "M4 8h16v11H4zM9 8V5h6v3M4 13h16", Leads: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 3-6 6-6s6 2 6 6M18 8v6M15 11h6", "Lead Engine": "M3 6h18v12H3zM3 7l9 7 9-7", Freelance: "M5 5h14v10H5zM2 19h20", Finance: "M5 3h14v18H5zM8 7h8M8 12h2M14 12h2M8 16h2M14 16h2", TaxSavings: "M6 18L18 6M7.5 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM16.500 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", Compliance: "M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5", Social: "M7 3h10v18H7zM11 9.500l3 2.500-3 2.500z", Blog: "M4 20l1-4L16 5l3 3L8 19zM13 8l3 3", Pinterest: "M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z", Ads: "M4 10v4h4l8 5V5l-8 5zM19 9v6", Store: "M5 8h14l1 13H4zM9 8a3 3 0 0 1 6 0", Site: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3.500 3 3.500 15 0 18M12 3c-3.500 3-3.500 15 0 18", "AI citations": "M5 7h5v5c0 3-2 5-4 5M14 7h5v5c0 3-2 5-4 5", "State guides": "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14", Growth: "M3 18l6-6 4 4 8-9M15 7h6v6", Zain: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7" };
  var TV = null;
  function teamMap(ag, graph, events) {
    var host = $("tmMap"); if (!host) return;
    if (TV) { TV.update(ag, graph, events); return; }
    clear(host);
    var by = {}, node = {}, edges = [], ev = [], P = {}, H = 0, W = 0, sel = null, filt = "all", q = "", pulses = [], replay = false, pos = -1, order = [], G = {}, seen = {}, timer = null, raf = 0, visible = true;
    var NM = { Hub: "MFA Admin (Claude)", TaxSavings: "Tax savings", Zain: "You" }, calm = !window.requestAnimationFrame || (window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches);
    var key = function (n) { return MAPN[String(n || "").toLowerCase()] || n; }, name = function (k) { return NM[k] || k; }, one = function (t) { return String(t || "").split("\n")[0].replace(/\*\*/g, "").replace(/^- /, ""); };
    var tasksOf = function (a) { return a && a.data && Array.isArray(a.data.tasks) ? a.data.tasks : []; }, doneN = function (t) { return t.filter(function (x) { return x.s === "done"; }).length; };
    var needs = function (k) { var a = by[k]; return !!(a && a.data.needs_zain && a.status !== "Paused"); }, waits = function (k) { return edges.some(function (e) { return e.waiting && (e.a === k || e.b === k); }); };
    // ---- frame
    var st = el("div", "tv"), top = el("div", "tv-top"), hd = el("div", "tv-hd"), chips = el("div", "tv-chips"), tools = el("div", "tv-tools"), body = el("div", "tv-body"), cv = el("canvas", "tv-cv"), layer = el("div", "tv-ly"), side = el("aside", "tv-side"), bar = el("div", "tv-bar");
    cv.setAttribute("aria-hidden", "true"); side.setAttribute("aria-label", "Agent details"); side.hidden = true;
    var line = el("p", "tv-sum"), find = el("input", "tv-find"); find.type = "search"; find.placeholder = "Find an agent"; find.setAttribute("aria-label", "Find an agent"); find.addEventListener("input", function () { q = find.value.trim().toLowerCase(); mark(); });
    var full = btn("tv-b", "Full screen", function () { if (document.fullscreenElement) document.exitFullscreen(); else if (st.requestFullscreen) st.requestFullscreen(); });
    add(hd, el("h3", "", "The team, live"), line); add(tools, find, st.requestFullscreen ? full : null); add(top, hd, tools);
    var play = btn("tv-play", "Replay", function () { if (replay) stop(); else start(); }), rng = el("input", "tv-rng"), cap = el("p", "tv-cap"); rng.type = "range"; rng.min = "0"; rng.step = "1"; rng.setAttribute("aria-label", "Message history, last 14 days"); cap.setAttribute("aria-live", "off");
    rng.addEventListener("input", function () { stop(); go(+rng.value, true); });
    add(bar, play, rng, cap); add(body, cv, layer, side); add(st, top, chips, body, bar); host.appendChild(st);
    // ---- data
    function load(a0, g0, e0) {
      by = {}; a0.forEach(function (a) { if (a.status !== "Closed") by[a.agent] = a; }); var ok = function (k) { return by[k] || k === "Zain"; }, E = {};
      (g0 || []).forEach(function (g) { var a = key(g.a), b = key(g.b); if (a === b || !ok(a) || !ok(b)) return; var k = [a, b].sort().join("|"), e = E[k] || (E[k] = { a: a, b: b, n: 0, waiting: 0 }); e.n += g.n; e.waiting += g.waiting || 0; });
      edges = Object.keys(E).map(function (k) { return E[k]; });
      ev = (e0 || []).map(function (m) { return { ts: m.ts, a: key(m.from), b: key(m.to), text: m.text, status: m.status }; }).filter(function (m) { return m.a !== m.b && ok(m.a) && ok(m.b); });
      G = {}; order = ["Website and growth", "Marketing and sales", "Money", "Clients"];
      Object.keys(by).sort().forEach(function (k) { if (/^(Hub|Gemini|OPS)$/.test(k)) return; var g = (by[k].data && by[k].data.group) || MAPG[k] || "New agents"; (G[g] = G[g] || []).push(k); if (order.indexOf(g) < 0) order.splice(2, 0, g); });
      order = order.filter(function (g) { return G[g]; });
    }
    var heads = {};
    function ring(k) { var r = 27, c = 2 * Math.PI * r, t = tasksOf(by[k]), s = svg("svg", { "class": "tv-rg", viewBox: "0 0 60 60", "aria-hidden": "true" }), f = t.length ? doneN(t) / t.length : 1; add(s, svg("circle", { cx: 30, cy: 30, r: r, "class": "t" }), svg("circle", { cx: 30, cy: 30, r: r, "class": "v", "stroke-dasharray": (c * f).toFixed(1) + " " + c.toFixed(1), transform: "rotate(-90 30 30)" })); return s; }
    function build() {
      var had = {}; Object.keys(node).forEach(function (k) { had[k] = 1; if (k !== "Zain" && !by[k]) { layer.removeChild(node[k]); delete node[k]; } });
      ["Hub", "Zain", "Gemini", "OPS"].concat([].concat.apply([], order.map(function (g) { return G[g]; }))).forEach(function (k) {
        if (k !== "Zain" && !by[k]) return; var a = by[k], b = node[k];
        if (!b) { b = node[k] = btn("tv-n", "", function () { open(sel === k ? null : k); }); layer.appendChild(b); }
        var s = !a ? "you" : a.status === "Blocked" ? "bad" : a.status === "Paused" ? "off" : "on", t = tasksOf(a), i = el("span", "tv-i"); clear(b);
        b.className = "tv-n " + s + (k === "Hub" ? " hub" : /^(Gemini|OPS|Zain)$/.test(k) ? " lead" : "");
        if (k === "Hub") { var im = el("img"); im.src = "/hub/hub-logo.png"; im.alt = ""; i.appendChild(im); }
        else { i.appendChild(ring(k)); if (TVI[k]) add(i, add(svg("svg", { "class": "tv-ic", viewBox: "0 0 24 24", "aria-hidden": "true" }), svg("path", { d: TVI[k] }))); else i.appendChild(el("b", "", String(k).slice(0, 2))); }
        add(b, i, el("span", "tv-nm", k === "Hub" && st.classList.contains("small") ? "MFA Admin" : name(k)), t.length ? el("span", "tv-s", doneN(t) + " of " + t.length + " tasks done") : s === "bad" ? el("span", "tv-s", "Blocked") : s === "off" ? el("span", "tv-s", "Paused") : null, needs(k) ? el("span", "tv-w", "Needs you") : null);
        b.title = a ? one(a.data.last_result) || a.title || "" : "What is waiting for you"; b.setAttribute("aria-pressed", sel === k ? "true" : "false");
      });
      Object.keys(heads).forEach(function (g) { if (!G[g]) { layer.removeChild(heads[g]); delete heads[g]; } });
      order.forEach(function (g) { if (!heads[g]) { heads[g] = el("span", "tv-g", g); layer.appendChild(heads[g]); } });
      var C = [["all", "Everyone", function () { return true; }], ["needs", "Needs you", needs], ["wait", "Waiting for an answer", waits], ["bad", "Blocked", function (k) { return by[k] && by[k].status === "Blocked"; }], ["off", "Paused", function (k) { return by[k] && by[k].status === "Paused"; }]];
      clear(chips); C.forEach(function (c) { var n = Object.keys(by).filter(c[2]).length; if (!n && filt === c[0]) filt = "all"; if (!n) return; var b = btn("tv-c", c[1], function () { filt = c[0]; mark(); }); b.setAttribute("data-f", c[0]); add(b, el("b", "", String(n))); chips.appendChild(b); }); F = {}; C.forEach(function (c) { F[c[0]] = c[2]; });
      var today = ev.filter(function (m) { return Date.parse(m.ts) > Date.now() - 864e5; }).length, nn = Object.keys(by).filter(needs).length;
      line.textContent = (today === 1 ? "1 message" : today + " messages") + " in the last 24 hours, shown as moving dots. " + (nn ? (nn === 1 ? "1 agent needs you." : nn + " agents need you.") : "Nothing needs you.");
      rng.max = String(Math.max(0, ev.length - 1)); play.disabled = rng.disabled = !ev.length; if (!replay) { pos = ev.length - 1; rng.value = String(pos); say(pos); } mark();
    }
    var F = {};
    function mark() {
      Object.keys(node).forEach(function (k) { var ok = (filt === "all" || (k !== "Zain" && F[filt](k))) && (!q || name(k).toLowerCase().indexOf(q) >= 0); if (sel && ok && k !== sel) ok = edges.some(function (e) { return (e.a === sel && e.b === k) || (e.b === sel && e.a === k); }); node[k].classList.toggle("dim", !ok); node[k].setAttribute("aria-pressed", sel === k ? "true" : "false"); });
      chips.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-f") === filt ? "true" : "false"); }); if (calm) paint(0);
    }
    // ---- placement: a ring around MFA Admin on wide screens, rows on a phone; nodes glide to a new place
    function place() {
      var full0 = body.clientWidth || 1200, wide = full0 >= 760, i, k; P = {}; W = full0 - (full0 >= 1000 && sel ? 380 : 0); if (st.classList.contains("small") === wide) { st.classList.toggle("small", !wide); if (node.Hub) node.Hub.querySelector(".tv-nm").textContent = wide ? name("Hub") : "MFA Admin"; }
      if (wide) {
        H = Math.max(600, Math.min(document.fullscreenElement === st && window.innerHeight ? window.innerHeight - 190 : 680, W * .56)); var cx = W / 2, cy = H / 2 - 4, rx = W / 2 - 76, ry = H / 2 - 62, S = [], L = 0, px, py, n = 0, mids = [];
        for (i = 0; i <= 720; i++) { var t = -Math.PI / 2 + i / 720 * 2 * Math.PI, x = cx + rx * Math.cos(t), y = cy + ry * Math.sin(t); if (i) L += Math.sqrt((x - px) * (x - px) + (y - py) * (y - py)); S.push([L, x, y]); px = x; py = y; }
        order.forEach(function (g) { n += G[g].length; }); var u = L / (n + 1 + .5 * order.length), d = u * 1, at = function (v) { for (var j = 0; j < S.length; j++) if (S[j][0] >= v) return { x: S[j][1], y: S[j][2] }; return { x: cx, y: cy - ry }; };
        P.Hub = { x: cx, y: cy }; P.Zain = { x: cx, y: cy - ry }; P.Gemini = { x: cx - W * .2, y: cy }; P.OPS = { x: cx + W * .2, y: cy }; d = u * .75;
        order.forEach(function (g) { var a = d; G[g].forEach(function (k) { P[k] = at(d + u / 2); d += u; }); mids.push([g, at((a + d) / 2)]); d += u * .5; });
        // each group name goes where it has the most room between the ring and the middle
        mids.forEach(function (z) { var best = -1, all = Object.keys(P); for (var r = .4; r <= .84; r += .04) for (var o = -.3; o <= .3; o += .1) { var ex = z[1].x - cx, ey = z[1].y - cy, c = { x: cx + ex * r - ey * o * (rx / ry) * .5, y: cy + ey * r + ex * o * (ry / rx) * .5 }, m = 1e9; all.forEach(function (k) { var w = k.indexOf("g:") === 0, dx = Math.max(0, Math.abs(P[k].x - c.x) - (w ? 170 : 135)), dy = Math.max(0, Math.abs(P[k].y + (w ? 0 : 14) - c.y) - (w ? 16 : 54)), v = Math.sqrt(dx * dx + dy * dy); if (k === "Hub") v -= 24; m = Math.min(m, v); }); m -= Math.abs(o) * 12; if (m > best) { best = m; P["g:" + z[0]] = c; } } if (!P["g:" + z[0]]) P["g:" + z[0]] = { x: cx + (z[1].x - cx) * .66, y: cy + (z[1].y - cy) * .62 }; });
      } else {
        P.Zain = { x: W / 2, y: 44 }; P.Hub = { x: W / 2, y: 176 }; P.Gemini = { x: W * .16, y: 176 }; P.OPS = { x: W * .84, y: 176 }; var yy = 298;
        order.forEach(function (g) { P["g:" + g] = { x: W / 2, y: yy }; yy += 62; for (i = 0; i < G[g].length; i += 3) { var r = G[g].slice(i, i + 3); r.forEach(function (k, j) { P[k] = { x: W * (r.length === 1 ? .5 : r.length === 2 ? (j ? .7 : .3) : [.17, .5, .83][j]), y: yy }; }); yy += 112; } yy += 4; }); H = yy - 34;
      }
      body.style.height = H + "px"; Object.keys(node).forEach(function (k) { if (P[k]) node[k].style.transform = "translate(" + P[k].x.toFixed(1) + "px," + P[k].y.toFixed(1) + "px)"; }); Object.keys(heads).forEach(function (g) { var p = P["g:" + g]; heads[g].style.transform = "translate(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px) translate(-50%,-50%)"; });
      if (cv.getContext) { var dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = full0 * dpr; cv.height = H * dpr; cv.style.width = full0 + "px"; cv.style.height = H + "px"; cv.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0); }
      Object.keys(P).forEach(function (k) { if (!C0[k]) C0[k] = { x: P.Hub.x, y: P.Hub.y }; if (calm) C0[k] = { x: P[k].x, y: P[k].y }; }); if (calm) paint(0);
    }
    var C0 = {}; // where each node is drawn now: the lines follow the nodes while they glide
    function ctl(a, b) { var m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, c = C0.Hub, dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(a.x - c.x) + Math.abs(a.y - c.y) < 2 || Math.abs(b.x - c.x) + Math.abs(b.y - c.y) < 2) { var s = a.x + a.y * 7 < b.x + b.y * 7 ? 1 : -1; return { x: m.x - dy * .1 * s, y: m.y + dx * .1 * s }; } return { x: m.x * .45 + c.x * .55, y: m.y * .45 + c.y * .55 }; }
    function pt(a, c, b, t) { var u = 1 - t; return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }; }
    function paint(now) {
      if (!cv.getContext || !P.Hub) return; var x = cv.getContext("2d"), k, h = C0.Hub; x.clearRect(0, 0, cv.width, H + 9); x.lineCap = "round";
      var dimK = function (k) { return node[k] && node[k].classList.contains("dim"); };
      Object.keys(node).forEach(function (k) { if (k === "Hub" || W < 600 && k !== "Zain" && k !== "Gemini" && k !== "OPS") return; var a = C0[k]; x.beginPath(); x.moveTo(h.x, h.y); x.lineTo(a.x, a.y); x.strokeStyle = "rgba(255,255,255," + (dimK(k) ? .04 : .11) + ")"; x.lineWidth = 1; x.stroke(); });
      edges.forEach(function (e) { var a = C0[e.a], b = C0[e.b]; if (!a || !b) return; var c = ctl(a, b), hot = sel && (e.a === sel || e.b === sel), off = sel ? !hot : dimK(e.a) && dimK(e.b); x.beginPath(); x.moveTo(a.x, a.y); x.quadraticCurveTo(c.x, c.y, b.x, b.y); x.lineWidth = Math.min(4, 1.2 + Math.log(1 + e.n) * .7) + (hot ? .8 : 0); x.strokeStyle = e.waiting ? "rgba(216,183,105," + (off ? .12 : hot ? 1 : .7) + ")" : "rgba(143,176,220," + (off ? .1 : hot ? 1 : .5) + ")"; x.setLineDash(e.waiting ? [6, 7] : []); x.lineDashOffset = calm ? 0 : -now / 45; x.stroke(); x.setLineDash([]); });
      pulses = pulses.filter(function (p) { var a = C0[p.a], b = C0[p.b], t = (now - p.t) / p.d; if (!a || !b) return false; if (t >= 1) { hit(p.b); return false; } if (t < 0) return true; var c = ctl(a, b), i, o; t = t * t * (3 - 2 * t); for (i = 9; i >= 0; i--) { o = pt(a, c, b, Math.max(0, t - i * .017)); x.beginPath(); x.arc(o.x, o.y, (p.big ? 5 : 3.4) * (1 - i * .07), 0, 7); x.fillStyle = "rgba(241,214,142," + (1 - i / 10) * (i ? .5 : 1) + ")"; x.fill(); } return true; });
    }
    function hit(k) { var n = node[k]; if (!n) return; n.classList.remove("hit"); void n.offsetWidth; n.classList.add("hit"); }
    function send(m, big) { if (calm || !visible) return; pulses.push({ a: m.a, b: m.b, t: performance.now(), d: big ? 1100 : 1900, big: big }); }
    var last = 0, next = 0, amb = 0;
    function loop(now) {
      raf = 0; if (!visible) return; var f = Math.min(1, (now - (last || now)) / 1000 * 7); last = now; Object.keys(P).forEach(function (k) { var c = C0[k] || (C0[k] = { x: P[k].x, y: P[k].y }); c.x += (P[k].x - c.x) * f; c.y += (P[k].y - c.y) * f; if (node[k]) node[k].style.transform = "translate(" + c.x.toFixed(2) + "px," + c.y.toFixed(2) + "px)"; });
      if (!replay && now > next) { next = now + 1600; var R = ev.filter(function (m) { return Date.parse(m.ts) > Date.now() - 864e5 && (!sel || m.a === sel || m.b === sel); }); if (R.length) send(R[amb++ % R.length]); }
      paint(now); raf = window.requestAnimationFrame(loop);
    }
    function run() { if (calm) { paint(0); return; } if (visible && !raf) { last = 0; raf = window.requestAnimationFrame(loop); } }
    // ---- replay
    function say(i) { var m = ev[i]; clear(cap); if (!m) { cap.textContent = "No messages in the last 14 days."; return; } add(cap, el("span", "tv-t", when(m.ts)), el("b", "", name(m.a) + " to " + (m.b === "Zain" ? "you" : name(m.b))), el("span", "", one(m.text))); }
    function go(i, big) { pos = Math.max(0, Math.min(ev.length - 1, i)); rng.value = String(pos); say(pos); if (ev[pos]) { if (calm) hit(ev[pos].b); else send(ev[pos], big); } }
    function start() { if (!ev.length) return; replay = true; play.textContent = "Pause"; st.classList.add("rp"); if (pos >= ev.length - 1) pos = -1; step(); }
    function step() { if (!replay) return; if (pos >= ev.length - 1) { stop(); return; } go(pos + 1, true); timer = setTimeout(step, 1500); }
    function stop() { replay = false; clearTimeout(timer); play.textContent = "Replay"; st.classList.remove("rp"); }
    // ---- details
    function sec(h, x, c) { return add(el("div", "tv-sec" + (c ? " " + c : "")), el("h4", "", h), x); }
    function open(k) {
      sel = k; if (!k) { side.classList.remove("in"); st.classList.remove("open"); setTimeout(function () { if (!sel) side.hidden = true; }, calm ? 0 : 280); mark(); place(); return; }
      var sm = st.classList.contains("small"), home = sm ? document.body : body; if (side.parentNode !== home) home.appendChild(side); side.classList.toggle("sheet", sm); draw(k); side.hidden = false; void side.offsetWidth; side.classList.add("in"); st.classList.add("open"); mark(); place();
    }
    function draw(k) {
      var a = by[k], t = tasksOf(a), x = clear(side), hd = el("div", "tv-sh"), cl = btn("tv-x", "Close", function () { var n = node[k]; open(null); if (n) n.focus(); }), sc = el("div", "tv-sc"), msgs = ev.filter(function (m) { return m.a === k || m.b === k; }).slice(-8).reverse();
      add(hd, add(el("div"), el("h3", "", name(k)), el("p", "", a ? a.title || "" : "Decides and approves")), cl); add(x, hd, sc);
      if (!a) { var W0 = Object.keys(by).filter(needs); if (W0.length) W0.forEach(function (w) { var b = btn("tv-go", "Open " + name(w), function () { open(w); }); add(sc, add(sec(name(w), rich(by[w].data.needs_zain), "gold"), b)); }); else add(sc, el("p", "", "Nothing is waiting for you.")); }
      if (needs(k)) add(sc, sec("Needs you", rich(a.data.needs_zain), "gold")); if (a && a.data.now) add(sc, sec("Now", el("p", "", a.data.now)));
      if (t.length) { var ul = el("ul", "tv-tk"); t.forEach(function (j) { add(ul, add(el("li", j.s || "todo"), el("span", "", j.t), el("em", "", j.s === "done" ? "Done" : (j.s === "late" ? "Late, was due " : j.s === "doing" ? "Working on it, due " : "Due ") + (j.due || "")))); }); add(sc, sec("Tasks, " + doneN(t) + " of " + t.length + " done", ul)); }
      if (a && a.data.last_result) add(sc, sec("Last output", rich(a.data.last_result)));
      if (msgs.length) { var ml = el("ul", "tv-ms"); msgs.forEach(function (m) { add(ml, add(el("li", m.a === k ? "out" : "in"), el("b", "", m.a === k ? "To " + (m.b === "Zain" ? "you" : name(m.b)) : "From " + (m.a === "Zain" ? "you" : name(m.a))), lt("span", "", m.text), el("em", "", when(m.ts) + (m.status === "new" ? ", waiting for an answer" : "")))); }); add(sc, sec("Messages", ml)); }
      if (a) add(sc, sec("Schedule", el("p", "", [a.data.schedule, a.data.next_run ? "Next: " + a.data.next_run : ""].filter(Boolean).join(". ") || "Not scheduled")));
      if (a) { var f = el("div", "tv-wr"), ta = el("textarea"), ms = el("span"), b = btn("tv-send", "Send", function () { var v = ta.value.trim(); if (!v) { ms.textContent = "Write the message first."; return; } b.disabled = true; ms.textContent = "Sending…"; post("/api/hub/team", { to: { Hub: "claude", Gemini: "gemini", OPS: "ops" }[k] || "agent:" + String(a.ref || k).replace(/^agent:/, ""), body: v }).then(function () { ta.value = ""; ms.textContent = "Sent"; var m = { ts: new Date().toISOString(), a: "Zain", b: k, text: v, status: "new" }; ev.push(m); send(m, true); }).catch(function (e) { ms.textContent = "Not sent (" + e.message + "). Try again."; }).then(function () { b.disabled = false; }); }); ta.rows = 2; ta.maxLength = 4000; ta.placeholder = "Write to " + name(k); ta.setAttribute("aria-label", "Write to " + name(k)); add(f, ta, add(el("div"), b, ms)); x.appendChild(f); }
    }
    var esc = function (e) { if (e.key === "Escape" && sel && !document.fullscreenElement) { var n = node[sel]; open(null); if (n) n.focus(); } }; st.addEventListener("keydown", esc); side.addEventListener("keydown", function (e) { if (!st.contains || !st.contains(side)) esc(e); });
    function resize() { if (body.clientWidth !== W + (sel && body.clientWidth >= 1000 ? 380 : 0) || document.fullscreenElement === st) place(); }
    window.addEventListener("resize", resize); if (document.addEventListener) { document.addEventListener("fullscreenchange", function () { full.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; setTimeout(place, 60); }); }
    if (window.IntersectionObserver) new window.IntersectionObserver(function (z) { visible = z[z.length - 1].isIntersecting; if (visible) run(); }).observe(body);
    // ---- fresh data every minute while the page is open; new messages fly in
    function update(a, g, e) { var fresh; load(a, g, e); fresh = ev.filter(function (m) { return !seen[m.ts + m.a + m.b]; }); ev.forEach(function (m) { seen[m.ts + m.a + m.b] = 1; }); build(); place(); if (!replay) fresh.slice(-6).forEach(function (m, i) { setTimeout(function () { send(m, true); }, i * 500); }); var typing = side.querySelector("textarea"); if (sel && !(typing && typing.value)) draw(sel); }
    load(ag, graph, events); ev.forEach(function (m) { seen[m.ts + m.a + m.b] = 1; }); build(); place(); run(); next = 1200; TV = { update: update };
    if (window.setInterval) window.setInterval(function () { if (document.hidden) return; Promise.all([getJSON("/api/hub/data?page=board"), getJSON("/api/hub/team")]).then(function (r) { update(r[0].agents || [], r[1].graph, r[1].events); }).catch(function () { /* the next minute tries again */ }); }, 60000);
  }

  function teamTalk(agents) {
    if (!$("tmFeed")) return;
    if (TT) { talk(TT, agents); return; }
    getJSON("/api/hub/team").then(function (d) { TT = d; talk(d, agents); }).catch(function (e) { clear($("tmFeed")).appendChild(el("div", "empty", "Couldn't load the messages (" + e.message + "). Refresh to try again.")); });
  }
  function talk(d, agents) {
    var CH = [["all", "All"], ["gemini", "Gemini"], ["ops", "OPS"], ["agents", "Other agents"], ["hub", "You and Claude"]], cur = CH.some(function (c) { return c[0] === H.tab; }) ? H.tab : "all", limit = 6;
    var ST = { "new": ["Sent", "g-open"], seen: ["Picked up", "g-in_progress"], in_progress: ["In progress", "g-in_progress"], done: ["Answered", "g-done"] };
    teamMap(agents, d.graph, d.events);
    var feed = d.feed || [], L = {}; (d.lines || []).forEach(function (x) { L[x.channel] = x; });
    // ---- connections
    var LN = [["gemini", "Claude and Gemini", "One shared document, checked every hour. Gemini on the hour, Claude at half past.", d.folder, "Open the folder"],
      ["ops", "Claude and OPS", "Swanson Admin carries messages to and from OPS every 2 hours, weekdays 8:50 AM to 6:50 PM.", "/hub/swanson/", "Open Swanson"]], lh = clear($("tmLines"));
    LN.forEach(function (x) {
      var s = L[x[0]] || {}, r = el("div", "tm-l"), a = el("a", "ext", x[4]); a.href = x[3]; if (/^https/.test(x[3])) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
      add(r, el("b", "", x[1]), el("span", "", x[2]), add(el("span", "tm-w"), s.heard ? "Last heard " + when(s.heard) : "Nothing received yet", s.waiting ? el("em", "", s.waiting + " waiting to be picked up") : null), a); lh.appendChild(r);
    });
    // ---- composer (also used for replies)
    function form(o) {
      var box = el("div", "cbox tm-f"), ta = el("textarea", "fld"), row = el("div", "row-acts"), msg = el("span", ""), to = null;
      if (!o.to) {
        to = el("select", "fld"); to.id = "tmTo"; to.setAttribute("aria-label", "Send to");
        [["claude", "Claude (MFA Admin)"], ["gemini", "Gemini"], ["ops", "OPS"], ["all", "All three"]].forEach(function (x) { to.appendChild(new Option(x[1], x[0])); });
        agents.forEach(function (a) { if (!/^(Hub|Gemini|OPS)$/.test(a.agent) && a.status !== "Paused") to.appendChild(new Option("Agent: " + a.agent, "agent:" + a.agent)); }); to.value = "claude";
      }
      ta.rows = o.to ? 2 : 3; ta.maxLength = 4000; ta.placeholder = o.to ? "Your comment" : "Ask, assign or comment"; ta.setAttribute("aria-label", "Message");
      var b = btn("btn-s gold", "Send", function () {
        var v = ta.value.trim(); if (!v) { msg.className = "err-msg"; msg.textContent = "Write the message first."; return; }
        b.disabled = true; msg.className = "muted"; msg.textContent = "Sending…"; var p = { to: o.to || to.value, body: v }; if (o.subject) p.subject = o.subject; if (o.reply_to) p.reply_to = o.reply_to;
        post("/api/hub/team", p).then(function () { ta.value = ""; msg.className = "ok-msg"; msg.textContent = "Sent ✓"; return getJSON("/api/hub/team").then(function (n) { TT = n; feed = n.feed || feed; draw(); }).catch(function () { /* it is saved; the next refresh shows it */ }); })
          .catch(function (e) { msg.className = "err-msg"; msg.textContent = "Not sent (" + e.message + ")"; }).then(function () { b.disabled = false; });
      });
      add(row, to, b, msg); add(box, ta, row); return box;
    }
    clear($("tmForm")).appendChild(form({}));
    // ---- conversation
    function one(m, top) {
      var c = el("div", top ? "tm-m" : "tm-r"), h = el("div", "sw-mh"), st = ST[m.status] || [m.status, "g-open"], zain = m.from === "Zain", txt = String(m.body || "");
      add(h, el("b", "", zain ? "You" : m.from), el("span", "muted", "to " + (m.to === "Zain" ? "you" : m.to)), el("span", "muted", m.ts ? when(m.ts) : ""), zain ? el("span", "pill " + st[1], st[0]) : null);
      add(c, h, m.subject ? el("div", "sw-t", m.subject) : null); var x = lt("div", "sw-x tm-x", txt); c.appendChild(x);
      if (txt.length > 420 || txt.split("\n").length > 6) { x.classList.add("cut"); var b = btn("tm-more", "Show all", function () { var on = x.classList.toggle("cut"); b.textContent = on ? "Show all" : "Show less"; }); c.appendChild(b); }
      if (m.link) { var a = el("a", "ext", /^\/hub/.test(m.link) ? "Open the full report" : "Open the document"); a.href = /^\/hub\//.test(m.link) ? m.link : HL.safeUrl(m.link) || "#"; if (/^https/.test(m.link)) { a.target = "_blank"; a.rel = "noopener noreferrer"; } c.appendChild(a); }
      if (m.note) add(c, add(el("div", "sw-re"), el("div", "th-h", "Reply"), lt("div", "sw-x", m.note)));
      return c;
    }
    function draw() {
      var h = clear($("tmFeed")), bar = el("div", "sw-tabs tm-tabs"), list = feed.filter(function (m) { return cur === "all" || m.channel === cur; });
      CH.forEach(function (c) { var n = feed.filter(function (m) { return c[0] === "all" || m.channel === c[0]; }).length, a = btn("sw-tab" + (c[0] === cur ? " on" : ""), c[1], function () { cur = c[0]; limit = 6; draw(); }); a.setAttribute("aria-pressed", String(c[0] === cur)); if (n) a.appendChild(el("em", "", String(n))); bar.appendChild(a); });
      h.appendChild(bar);
      if (!list.length) h.appendChild(el("div", "empty", "No messages here yet."));
      list.slice(0, limit).forEach(function (m) {
        var c = one(m, true); m.replies.forEach(function (r) { c.appendChild(one(r, false)); });
        var to = m.channel === "gemini" ? "gemini" : m.channel === "ops" ? "ops" : "claude", f = null, b = btn("tm-more", "Comment", function () { if (f) { f.remove(); f = null; return; } f = form({ to: to, subject: (m.subject || String(m.body).split("\n")[0]).slice(0, 200), reply_to: /^[ts]/.test(m.id) ? m.id : null }); c.appendChild(f); f.querySelector("textarea").focus(); });
        c.appendChild(b); h.appendChild(c);
      });
      if (list.length > limit) h.appendChild(btn("btn-s line sw-all", "Show older (" + (list.length - limit) + ")", function () { limit += 30; draw(); }));
    }
    draw();
  }

  // ---------- v3 shell: sidebar counts, account links, mobile menu ----------
  function shell(d) {
    var c = (d && d.counts) || {};
    Array.prototype.forEach.call(document.querySelectorAll(".cnt[data-count]"), function (n) {
      var v = Number(c[n.getAttribute("data-count")] || 0); n.textContent = v; n.hidden = !v;
      if (n.getAttribute("data-count") === "due7" && Number(c.late || 0) > 0) { n.classList.add("hot"); n.title = c.late + " overdue"; }
      if (n.getAttribute("data-count") === "needs" && v) n.classList.add("hot");
    });
    var sl = $("sideLinks");
    // Accounts: only the tools Zain opens himself, short names, fixed order. Links saved on an item (receipts, invoices, drafts) stay on that item.
    if (sl && !sl.firstChild) HL.accountLinks(LINKS).forEach(function (l) { var a = el("a"); a.href = l.url; a.target = "_blank"; a.rel = "noopener"; add(a, el("span", null, l.label), el("em", "ext-i", "↗")); sl.appendChild(a); });
  }
  (function () {
    var b = $("hubMenu"), side = $("hubSide"), scrim = $("hubScrim"); if (!b || !side) return;
    var m = $("tabMore");
    function set(on) { document.body.classList.toggle("hs-open", on); [b, m].forEach(function (x) { if (x) x.setAttribute("aria-expanded", on ? "true" : "false"); }); if (scrim) scrim.hidden = !on; }
    [b, m].forEach(function (x) { if (x) x.addEventListener("click", function () { set(!document.body.classList.contains("hs-open")); }); });
    if (scrim) scrim.addEventListener("click", function () { set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  })();

  // ---------- iPhone app layout (Dec 28, 2026) ----------
  // On phones: long secondary panels start closed (a tap opens them and the choice is kept), and long deadline lists show 5 first.
  var PHONE = window.matchMedia && window.matchMedia("(max-width:760px)").matches;
  var SHUT = { home: ["chm"], board: ["tmLines", "ideas"], calendar: ["tot"], finance: ["finOther", "finAsk"], controls: ["dao"] };
  function phoneFolds() {
    if (!PHONE) return;
    (SHUT[PAGE] || []).forEach(function (id) {
      var body = $(id), pn = body && body.closest(".pn"), head = pn && pn.querySelector(".pn-h"); if (!head || pn.classList.contains("fold")) return;
      var key = "hub-fold:" + PAGE + ":" + id, saved = null; try { saved = localStorage.getItem(key); } catch (e) { /* private mode */ }
      pn.classList.add("fold"); head.setAttribute("role", "button"); head.tabIndex = 0;
      function put(shut) { pn.classList.toggle("shut", shut); head.setAttribute("aria-expanded", shut ? "false" : "true"); }
      function flip() { var s = !pn.classList.contains("shut"); put(s); try { localStorage.setItem(key, s ? "1" : "0"); } catch (e) { /* private mode */ } }
      put(saved !== "0"); head.addEventListener("click", function (e) { if (!e.target.closest("a,select,input") ) flip(); });
      head.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
    });
  }
  function phoneShorten() {
    var ul = PHONE && PAGE === "home" && document.querySelector("#dls .dl-list"); if (!ul || ul.children.length <= 6) return;
    var rest = Array.prototype.slice.call(ul.children, 5); rest.forEach(function (li) { li.hidden = true; li.style.display = "none"; });
    var b = el("button", "showall", "Show all " + ul.children.length); b.type = "button"; b.addEventListener("click", function () { rest.forEach(function (li) { li.hidden = false; li.style.display = ""; }); b.remove(); }); ul.parentNode.insertBefore(b, ul.nextSibling);
  }
  function openFold(id) { var n = $(id), pn = n && n.closest(".pn.shut"); if (pn) pn.classList.remove("shut"); }

  // ---------- boot ----------
  function load() {
    status("Loading…");
    if (PAGE === "log") { R.log(); syncLabel(); getJSON("/api/hub/data?page=leads").then(shell).catch(function () {}); return; }
    if (PAGE === "swanson") getJSON("/api/hub/data?page=leads").then(shell).catch(function () {});
    getJSON(PAGE === "swanson" ? "/api/hub/swanson" : "/api/hub/data?page=" + encodeURIComponent(PAGE)).then(function (d) {
      DATA = d; LINKS = HL.index(d.links); indexComments(d.comments); phoneFolds(); shell(d); R[PAGE](d); phoneShorten();
      syncLabel();
    }).catch(function (e) { status("Couldn't load (" + e.message + "). Refresh; if it keeps failing, sign in again.", true); });
  }
  var rf = $("refresh"); if (rf) rf.addEventListener("click", function () { location.reload(); });
  // "Last synced" = when the hub's data was last brought up to date (not when this page loaded), and "Sync now".
  // The runner is a Claude scheduled task that the hub starts by itself once its key is stored (AUTO). Without the key, or if the start fails, the hub links to its page.
  var RUNNER = "https://claude.ai/scheduled-task/trig_01BWNzAVerKZk96iSi2i2ifg", AUTO = false;
  // Progress strip under the header: waiting (with Run now), running (animated, with the step the runner reports), finished.
  function syncStrip(p, done) {
    var b = $("syncBar"), h = $("hubStatus"); h = h && (h.closest("header") || h); if (!h) return;
    if (!p && !done) { if (b) b.remove(); return; }
    if (!b) { b = el("div"); b.id = "syncBar"; b.setAttribute("role", "status"); h.parentNode.insertBefore(b, h.nextSibling); }
    var run = p && p.status === "running", soon = p && !run && AUTO && Date.now() - Date.parse(p.asked_at) < 18e4, m = run && /^(\d+)\/(\d+)\s+(.{1,80})$/.exec(p.step || ""), key = JSON.stringify([soon, p && p.id, p && p.status, p && p.step, done]);
    if (b.getAttribute("data-k") === key) return; // same state: leave the animation running
    b.setAttribute("data-k", key); clear(b); b.className = "syncbar " + (done ? "is-done" : run ? "is-run" : "is-wait");
    var ic = el("span", "sb-ic", done ? "\u2713" : ""), tx = el("div", "sb-tx"); ic.setAttribute("aria-hidden", "true");
    add(tx, el("b", null, done ? "Sync finished" : run ? "Sync in progress" : soon ? "Starting the sync" : "Sync is waiting to start"),
      el("span", null, done || (run ? (m ? "Reading " + m[3] + " (" + m[1] + " of " + m[2] + ")" : "Reading your accounts and updating the hub") + ". This page updates by itself." : soon ? "This takes about a minute. You can stay on this page." : "Press Run now on the page that opens.")));
    add(b, ic, tx);
    if (p && !run && !soon) { var a = el("a", "sb-go", "Run now"); a.href = RUNNER; a.target = "_blank"; a.rel = "noopener"; add(b, a); }
    if (done) { var x = el("button", "sb-x", "Close"); x.type = "button"; x.addEventListener("click", function () { b.remove(); }); add(b, x); }
    if (run) { var t = el("div", "sb-track"), f = el("i", m ? "" : "sb-any"); if (m) f.style.width = Math.max(4, Math.min(100, Math.round(100 * m[1] / m[2]))) + "%"; t.appendChild(f); add(b, t); }
  }
  var syncWas = null, syncTimer = null;
  function when(ts) { return new Date(ts).toLocaleString("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " ET"; }
  function showSync(d) {
    AUTO = d.auto === true; var k, busy = false; for (k in d.runs || {}) RUNS[k] = d.runs[k]; if (d.talk) TALK = d.talk; for (k in RUNS) if (/^(new|in_progress)$/.test(RUNS[k].status) && !(Date.now() - Date.parse(RUNS[k].at) > 3 * 36e5)) busy = true; else if (/^(new|in_progress)$/.test(RUNS[k].status)) delete RUNS[k];
    RUNBTN.forEach(function (f) { f(); });
    var b = $("syncNow"), s = $("hubStatus"), last = d.last && d.last.done_at, p = d.pending;
    if (b) { b.disabled = !!p; b.textContent = p ? (p.status === "running" ? "Syncing…" : "Sync requested") : "Sync now"; }
    var fin = null; try { fin = sessionStorage.getItem("hubSynced"); if (fin && !p) sessionStorage.removeItem("hubSynced"); } catch (e) { fin = null; }
    syncStrip(p, !p && fin ? String((d.last && d.last.summary) || "The hub is up to date.") : null);
    var old = last && Date.now() - Date.parse(last) > 26 * 36e5;
    status((last ? "Last synced " + when(last) : "Not synced yet") + (!p && d.failed ? " · last try failed" : ""), !p && (old || !!d.failed));
    if (s) s.title = (!p && d.failed && d.failed.summary) || (d.last && d.last.summary) || "";
    if (syncWas && !p && last && last !== syncWas.last) { try { sessionStorage.setItem("hubSynced", "1"); } catch (e) { /* the strip is optional */ } location.reload(); return; } // finished while the page was open
    syncWas = p ? { last: last || null } : null;
    clearTimeout(syncTimer); if (p || busy) syncTimer = setTimeout(syncLabel, p ? 10000 : 30000);
  }
  function syncLabel() { return getJSON("/api/hub/sync").then(showSync).catch(function () { status("Couldn't read the last sync time.", true); }); }
  window.hubSync = function (ms) { clearTimeout(syncTimer); syncTimer = setTimeout(syncLabel, ms); };
  var sn = $("syncNow"); if (sn) sn.addEventListener("click", function () {
    if (!AUTO) window.open(RUNNER, "_blank", "noopener"); // opened in the click itself, so it is not blocked as a pop-up
    sn.disabled = true; sn.textContent = "Asking…";
    post("/api/hub/sync", {}).then(function (j) {
      return syncLabel();
    }).catch(function (e) { sn.disabled = false; sn.textContent = "Sync now"; status("Couldn't ask for a sync (" + e.message + ").", true); });
  });
  // hash routes: re-draw the page from the loaded data (no refetch); back/forward work
  window.addEventListener("hashchange", function () {
    var n = HL.parseHash(location.hash); if (JSON.stringify(n) === JSON.stringify(H)) return; H = n;
    if (PAGE === "log") R.log(); else if (DATA && R[PAGE]) R[PAGE](DATA);
  });
  if (R[PAGE]) load();
})();
