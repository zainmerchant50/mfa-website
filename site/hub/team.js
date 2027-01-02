/* MFA Hub · "The team, live" (private page /hub/board/).
   One stage for the whole team, with three views of the same real data:
     Map    who talks to whom; every moving dot is a real message, every ring burst a logged job
     Day    what each agent did, hour by hour, with a line for "now" and a replay of the day
     Lanes  every agent sorted by what it needs: you, working, blocked, quiet, paused
   From the stage Zain answers decisions, writes to any agent, and closes his own deadlines.
   Text goes on the page with textContent or the hub's rich()/lt() helpers only. No HTML strings.
   hub.js calls HubTeam.mount(host, ui) once and .update(payload) on every refresh. */
(function () {
  "use strict";
  var TZ = "America/New_York", DAY = 864e5, SIDE_W = 400;

  // Agents log and write under several names; one card counts them all.
  var ALIAS = { "mfa admin": "Hub", "mfa admin (claude)": "Hub", hub: "Hub", claude: "Hub", "hub inbox": "Hub", "hub keeper": "Hub", "hub runner": "Hub", cfo: "Hub", inbox: "Hub", "stuck-item sweep": "Hub",
    "swanson admin": "OPS", "reel studio": "Social", "reel ideas": "Social", "trial reels": "Social", "price check": "Site", "forms qa": "Site", "tax savings": "TaxSavings", "lead handler": "Leads", "lead-followup": "Leads",
    "lead engine": "Lead Engine", "ai-seo": "AI citations", "ads analytics": "Ads", "zain (hub)": "Zain", zain: "Zain" };
  var GROUP = { Leads: "Clients", "Lead Engine": "Clients", Freelance: "Clients", Finance: "Money", TaxSavings: "Money", Compliance: "Money", Social: "Marketing and sales", Blog: "Marketing and sales", Pinterest: "Marketing and sales",
    Ads: "Marketing and sales", Store: "Marketing and sales", Site: "Website and growth", "AI citations": "Website and growth", "State guides": "Website and growth", Growth: "Website and growth" };
  var NICE = { Hub: "MFA Admin (Claude)", TaxSavings: "Tax savings", Zain: "You" };
  var ICON = { Gemini: "M3 7h6l2 2h10v10H3z", OPS: "M4 8h16v11H4zM9 8V5h6v3M4 13h16", Leads: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 3-6 6-6s6 2 6 6M18 8v6M15 11h6", "Lead Engine": "M3 6h18v12H3zM3 7l9 7 9-7",
    Freelance: "M5 5h14v10H5zM2 19h20", Finance: "M5 3h14v18H5zM8 7h8M8 12h2M14 12h2M8 16h2M14 16h2", TaxSavings: "M6 18L18 6M7.5 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM16.5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    Compliance: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5", Social: "M7 3h10v18H7zM11 9.5l3 2.5-3 2.5z", Blog: "M4 20l1-4L16 5l3 3L8 19zM13 8l3 3",
    Pinterest: "M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", Ads: "M4 10v4h4l8 5V5l-8 5zM19 9v6", Store: "M5 8h14l1 13H4zM9 8a3 3 0 0 1 6 0",
    Site: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3.5 3 3.5 15 0 18M12 3c-3.5 3-3.5 15 0 18", "AI citations": "M5 7h5v5c0 3-2 5-4 5M14 7h5v5c0 3-2 5-4 5", "State guides": "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14",
    Growth: "M3 18l6-6 4 4 8-9M15 7h6v6", Zain: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7", Posts: "M4 5h16v14H4zM4 10h16M9 3v4M15 3v4" };

  // ---------- time (always Eastern) ----------
  function ms(ts) { if (!ts) return NaN; var s = String(ts); if (/^\d{4}-\d\d-\d\d \d\d:\d\d(:\d\d)?$/.test(s)) s = s.replace(" ", "T") + "Z"; return Date.parse(s); }
  var FMT = null;
  function et(t) { // {ymd, min}: the Eastern calendar day and the minutes since its midnight
    if (!FMT) FMT = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    var p = {}; FMT.formatToParts(new Date(t)).forEach(function (x) { p[x.type] = x.value; });
    return { ymd: p.year + "-" + p.month + "-" + p.day, min: (+p.hour % 24) * 60 + +p.minute };
  }
  function shiftDay(ymd, n) { var d = new Date(ymd + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function dayName(ymd) { return new Date(ymd + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "short", day: "numeric" }); }
  function clock(min) { var h = Math.floor(min / 60) % 24, m = Math.round(min % 60); return (h % 12 || 12) + (m ? ":" + (m < 10 ? "0" : "") + m : "") + (h < 12 ? " AM" : " PM"); }
  function ago(t) { var m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + (Math.round(m / 1440) === 1 ? " day ago" : " days ago"); }
  function first(t) { return String(t || "").split("\n")[0].replace(/\*\*/g, "").replace(/^- /, ""); }
  function clip(t, n) { t = String(t || ""); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; }

  function mount(host, ui) {
    var el = ui.el, add = ui.add, clear = ui.clear, btn = ui.btn, svg = ui.svg, win = window, doc = document;
    var calm = !win.requestAnimationFrame || !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion:reduce)").matches);
    var tick = function () { return win.performance && win.performance.now ? win.performance.now() : Date.now(); };
    var store = function (k, v) { try { if (v === undefined) return win.localStorage.getItem(k); win.localStorage.setItem(k, v); } catch (e) { /* private mode: the choice lasts for this visit */ } return null; };

    // ---------- state ----------
    var by = {}, groups = {}, order = [], edges = [], msgs = [], jobs = [], needs = [], dues = [], posts = [], feed = [];
    var picked = /^(map|day|lanes)$/.test(store("hubTeamView") || ""), view = picked ? store("hubTeamView") : "map", sel = null, filt = "all", q = "", small = false, visible = true, seen = {}, firstLoad = true;
    var today = et(Date.now()).ymd, day = today;

    function key(n) { var s = String(n || ""), a = ALIAS[s.toLowerCase()]; if (a) return a; if (by[s]) return s; for (var k in by) if (k.toLowerCase() === s.toLowerCase()) return k; return s; }
    function name(k) { return NICE[k] || k; }
    function known(k) { return k === "Zain" || !!by[k]; }
    function tasksOf(k) { var a = by[k]; return a && a.data && Array.isArray(a.data.tasks) ? a.data.tasks : []; }
    function doneN(t) { return t.filter(function (x) { return x.s === "done"; }).length; }
    function statusOf(k) { var a = by[k]; return !a ? "you" : a.status === "Blocked" ? "bad" : a.status === "Paused" ? "off" : "on"; }
    function openNeeds(k) { return needs.filter(function (n) { return !n.answer && (!k || k === "Zain" || n.k === k); }); }
    function needsYou(k) { var a = by[k]; return !!a && a.status !== "Paused" && (!!a.data.needs_zain || openNeeds(k).length > 0); }
    function waits(k) { return edges.some(function (e) { return e.waiting && (e.a === k || e.b === k); }); }
    function jobsOf(k) { return jobs.filter(function (j) { return j.k === k; }); }
    function lastRun(k) { var a = by[k], t = a ? ms(a.at) : NaN, j = jobsOf(k); if (j.length && !(t > j[j.length - 1].t)) t = j[j.length - 1].t; return t; }
    function live(k) { return Date.now() - lastRun(k) < 90 * 6e4; }
    function ran24(k) { return Date.now() - lastRun(k) < DAY; }
    var FILTERS = [["all", "Everyone", function () { return true; }], ["needs", "Needs you", needsYou], ["wait", "Waiting for an answer", waits],
      ["bad", "Blocked", function (k) { return statusOf(k) === "bad"; }], ["off", "Paused", function (k) { return statusOf(k) === "off"; }]];
    function passes(k) { var f = FILTERS.filter(function (x) { return x[0] === filt; })[0] || FILTERS[0]; return (filt === "all" || (k !== "Zain" && f[2](k))) && (!q || name(k).toLowerCase().indexOf(q) >= 0); }

    function load(p) {
      by = {}; (p.agents || []).forEach(function (a) { if (a.status !== "Closed") { a.data = a.data || {}; by[a.agent] = a; } });
      var E = {};
      (p.graph || []).forEach(function (g) { var a = key(g.a), b = key(g.b); if (a === b || !known(a) || !known(b)) return; var id = [a, b].sort().join("|"), e = E[id] || (E[id] = { a: a, b: b, n: 0, waiting: 0 }); e.n += g.n; e.waiting += g.waiting || 0; });
      edges = Object.keys(E).map(function (id) { return E[id]; });
      msgs = (p.events || []).map(function (m) { return { kind: "msg", t: ms(m.ts), a: key(m.from), b: key(m.to), text: m.text, status: m.status }; }).filter(function (m) { return m.a !== m.b && known(m.a) && known(m.b) && !isNaN(m.t); });
      jobs = (p.log || []).map(function (r) { return { kind: "job", t: ms(r.ts), k: key(r.agent), who: r.agent, action: r.action || "", text: r.detail || r.action || "", link: r.link || null }; }).filter(function (j) { return known(j.k) && !isNaN(j.t); }).sort(function (x, y) { return x.t - y.t; });
      needs = (p.needs || []).filter(function (n) { return n.status !== "done"; }).map(function (n) { n.k = key(n.agent); return n; });
      dues = (p.deadlines || []).filter(function (d) { return d.status === "open" && /^zain$/i.test(d.owner || "") && d.due <= shiftDay(today, 7); });
      posts = (p.posts || []).filter(function (c) { return c.date && c.status !== "dropped"; });
      groups = {}; order = ["Website and growth", "Marketing and sales", "Money", "Clients"];
      Object.keys(by).sort().forEach(function (k) { if (/^(Hub|Gemini|OPS)$/.test(k)) return; var g = by[k].data.group || GROUP[k] || "New agents"; (groups[g] = groups[g] || []).push(k); if (order.indexOf(g) < 0) order.splice(2, 0, g); });
      order = order.filter(function (g) { return groups[g]; });
      // what moves on the map and scrolls in the bar: the last 48 hours of messages and agent jobs, oldest first
      feed = msgs.concat(jobs.filter(function (j) { return j.k !== "Zain"; })).filter(function (x) { return x.t > Date.now() - 2 * DAY; }).sort(function (x, y) { return x.t - y.t; });
      if (!feed.length) feed = msgs.slice(-12);
    }
    function allKeys() { return ["Hub", "Zain", "Gemini", "OPS"].concat([].concat.apply([], order.map(function (g) { return groups[g]; }))).filter(known); }

    // ---------- frame ----------
    var st = el("div", "tv"), top = el("header", "tv-top"), hd = el("div", "tv-hd"), sum = el("p", "tv-sum"), tools = el("div", "tv-tools"), cmd = el("div", "tv-cmd"), chips = el("div", "tv-chips"), body = el("div", "tv-body");
    var vMap = el("div", "tv-view v-map"), vDay = el("div", "tv-view v-day"), vLanes = el("div", "tv-view v-lanes"), side = el("aside", "tv-side"), bar = el("div", "tv-bar");
    var cv = el("canvas", "tv-cv"), layer = el("div", "tv-ly"); cv.setAttribute("aria-hidden", "true"); add(vMap, cv, layer);
    side.setAttribute("aria-label", "Details"); side.hidden = true;
    var seg = el("div", "tv-seg"); seg.setAttribute("role", "tablist"); seg.setAttribute("aria-label", "View");
    var VIEWS = [["map", "Map"], ["day", "Day"], ["lanes", "Lanes"]], segB = {};
    VIEWS.forEach(function (v) { var b = segB[v[0]] = btn("tv-sg", v[1], function () { show(v[0]); }); b.setAttribute("role", "tab"); seg.appendChild(b); });
    var find = el("input", "tv-find"); find.type = "search"; find.placeholder = "Find an agent"; find.setAttribute("aria-label", "Find an agent");
    find.addEventListener("input", function () { q = find.value.trim().toLowerCase(); mark(); if (view === "lanes") drawLanes(); });
    var full = btn("tv-b", "Full screen", function () { if (doc.fullscreenElement) doc.exitFullscreen(); else if (st.requestFullscreen) st.requestFullscreen(); });
    add(hd, el("h3", "", "The team, live"), sum); add(tools, seg, find, st.requestFullscreen ? full : null); add(top, hd, tools);
    var play = btn("tv-play", "Replay", function () { if (playing) stop(); else start(); }), rng = el("input", "tv-rng"), cap = el("p", "tv-cap");
    rng.type = "range"; rng.min = "0"; rng.step = "1"; cap.setAttribute("aria-live", "off");
    rng.addEventListener("input", function () { stop(); if (view === "day") dayAt(+rng.value, true); else go(+rng.value, true); });
    add(bar, play, rng, cap); add(body, vMap, vDay, vLanes, side); add(st, top, cmd, chips, body, bar); clear(host).appendChild(st);

    // ---------- command bar: write to anyone without leaving the stage ----------
    var to = el("select", "tv-to"), input = el("textarea", "tv-in"), sendB = btn("tv-send", "Send", function () { send(); }), note = el("span", "tv-note"), quick = el("div", "tv-quick");
    to.setAttribute("aria-label", "Send to"); input.rows = 1; input.maxLength = 4000; input.setAttribute("aria-label", "Message to the team"); note.setAttribute("role", "status");
    input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
    input.addEventListener("input", grow); to.addEventListener("change", function () { drawQuick(); hint(); });
    add(cmd, add(el("div", "tv-cmd-r"), to, input, sendB), add(el("div", "tv-cmd-s"), quick, note));
    function grow() { if (!input.style) return; input.style.height = "auto"; input.style.height = Math.min(140, Math.max(42, input.scrollHeight || 42)) + "px"; }
    function hint() { var k = to.value; input.placeholder = small ? "Your message" : k === "all" ? "Tell MFA Admin, Gemini and OPS what you need…" : "Tell " + name(k) + " what you need…"; }
    function drawTo() {
      var keep = to.value || "Hub"; clear(to);
      [["Hub", "MFA Admin (Claude)"], ["all", "MFA Admin, Gemini and OPS"]].concat(by.Gemini ? [["Gemini", "Gemini"]] : [], by.OPS ? [["OPS", "OPS"]] : []).forEach(function (x) { to.appendChild(new Option(x[1], x[0])); });
      order.forEach(function (g) { groups[g].forEach(function (k) { to.appendChild(new Option(name(k) + (statusOf(k) === "off" ? " (paused)" : ""), k)); }); });
      to.value = keep === "all" || known(keep) && keep !== "Zain" ? keep : "Hub"; if (!to.value) to.value = "Hub"; hint(); drawQuick();
    }
    function fill(text, target) { if (target) { to.value = target; hint(); } input.value = text; grow(); input.focus(); drawQuick(); }
    function drawQuick() {
      var k = to.value, agent = k !== "all" && !/^(Hub|Gemini|OPS)$/.test(k) && !!by[k], n = name(k); clear(quick);
      quick.appendChild(btn("tv-q", "Ask for an update", function () { fill("Send me a short status update: what is done, what is next and what you need from me."); }));
      quick.appendChild(btn("tv-q", "Give a task", function () { fill("Task: "); }));
      if (agent) {
        quick.appendChild(btn("tv-q", "Run it now", function () { fill("Run " + n + " now and post the result on the hub.", "Hub"); }));
        quick.appendChild(statusOf(k) === "off" ? btn("tv-q", "Turn it back on", function () { fill("Turn " + n + " back on.", "Hub"); }) : btn("tv-q", "Pause it", function () { fill("Pause " + n + " until I say otherwise.", "Hub"); }));
      }
    }
    function send() {
      var v = input.value.trim(), k = to.value; if (!v) { say("Write the message first.", "err"); input.focus(); return; }
      var a = by[k], dest = k === "all" ? "all" : ({ Hub: "claude", Gemini: "gemini", OPS: "ops" }[k] || "agent:" + String((a && a.ref) || k).replace(/^(agent:)+/, ""));
      sendB.disabled = true; say("Sending…");
      ui.post("/api/hub/team", { to: dest, body: v }).then(function () {
        input.value = ""; grow(); st.classList.add("sent"); setTimeout(function () { st.classList.remove("sent"); }, 900);
        var who = k === "all" ? ["Hub", "Gemini", "OPS"].filter(known) : [k], sched = a && a.data.schedule ? " It checks: " + first(a.data.schedule) + "." : "";
        who.forEach(function (w, i) { var m = { kind: "msg", t: Date.now(), a: "Zain", b: w, text: v, status: "new" }; msgs.push(m); feed.push(m); seen[m.t + m.a + m.b] = 1; setTimeout(function () { fly(m, true); }, i * 260); });
        say("Sent to " + (k === "all" ? "MFA Admin, Gemini and OPS" : name(k)) + "." + (k === "all" ? "" : sched), "ok"); if (sel === k) drawSide(k); if (ui.afterSend) ui.afterSend();
      }).catch(function (e) { say("Not sent (" + e.message + "). Your text is still in the box.", "err"); }).then(function () { sendB.disabled = false; });
    }
    function say(t, cls) { note.className = "tv-note" + (cls ? " " + cls : ""); note.textContent = t; }

    // ---------- summary line and filters ----------
    function count(span, n) { // numbers climb to their value the first time they show
      var from = +span.getAttribute("data-n") || 0; span.setAttribute("data-n", String(n)); if (calm || from === n || !win.requestAnimationFrame) { span.textContent = String(n); return; }
      var t0 = tick(); (function step() { var f = Math.min(1, (tick() - t0) / 700), e = 1 - Math.pow(1 - f, 3); span.textContent = String(Math.round(from + (n - from) * e)); if (f < 1) win.requestAnimationFrame(step); })();
    }
    var sN = { m: el("b"), j: el("b"), d: el("b") }, sumTail = el("span"), inbox = btn("tv-inbox", "", function () { open(sel === "Zain" ? null : "Zain"); });
    add(sum, sN.m, " messages and ", sN.j, " jobs in the last 24 hours. ", sumTail);
    function drawSummary() {
      var d24 = Date.now() - DAY, nd = openNeeds().length, late = dues.filter(function (d) { return d.due < today; }).length;
      count(sN.m, msgs.filter(function (m) { return m.t > d24; }).length); count(sN.j, jobs.filter(function (j) { return j.t > d24 && j.k !== "Zain"; }).length);
      sumTail.textContent = nd ? "" : "Nothing is waiting for you.";
      inbox.hidden = !nd && !dues.length; clear(inbox);
      add(inbox, el("b", "", String(nd || dues.length)), nd ? (nd === 1 ? " decision waits for you" : " decisions wait for you") : (dues.length === 1 ? " deadline of yours" : " deadlines of yours"), late ? el("em", "", "· " + late + (late === 1 ? " deadline late" : " deadlines late")) : null);
      inbox.setAttribute("aria-pressed", sel === "Zain" ? "true" : "false");
      clear(chips);
      FILTERS.forEach(function (f) { var n = Object.keys(by).filter(f[2]).length; if (!n && filt === f[0]) filt = "all"; if (!n) return; var b = btn("tv-c", f[1], function () { filt = f[0]; mark(); if (view === "lanes") drawLanes(); }); b.setAttribute("data-f", f[0]); b.setAttribute("aria-pressed", filt === f[0] ? "true" : "false"); add(b, el("b", "", String(n))); chips.appendChild(b); });
      chips.appendChild(inbox);
    }

    // ---------- map ----------
    var node = {}, heads = {}, P = {}, C0 = {}, W = 0, Hh = 0, pulses = [], raf = 0, last = 0, nextAmb = 0, amb = 0;
    function ring(k) { var r = 27, c = 2 * Math.PI * r, t = tasksOf(k), s = svg("svg", { "class": "tv-rg", viewBox: "0 0 60 60", "aria-hidden": "true" }), f = t.length ? doneN(t) / t.length : 1;
      add(s, svg("circle", { cx: 30, cy: 30, r: r, "class": "t" }), svg("circle", { cx: 30, cy: 30, r: r, "class": "v", "stroke-dasharray": (c * f).toFixed(1) + " " + c.toFixed(1), transform: "rotate(-90 30 30)" })); return s; }
    function icon(k, cls) { var w = el("span", cls || "tv-i"); if (k === "Hub") { var lg = el("img"); lg.src = "/hub/hub-logo.png"; lg.alt = ""; w.appendChild(lg); } else if (ICON[k]) add(w, add(svg("svg", { "class": "tv-ic", viewBox: "0 0 24 24", "aria-hidden": "true" }), svg("path", { d: ICON[k] }))); else w.appendChild(el("b", "", String(k).slice(0, 2))); return w; }
    function buildMap() {
      Object.keys(node).forEach(function (k) { if (!known(k)) { layer.removeChild(node[k]); delete node[k]; } });
      allKeys().forEach(function (k) {
        var a = by[k], b = node[k], s = statusOf(k), t = tasksOf(k), i, n24;
        if (!b) { b = node[k] = btn("tv-n", "", function () { open(sel === k ? null : k); }); layer.appendChild(b); }
        clear(b); b.className = "tv-n " + s + (k === "Hub" ? " hub" : /^(Gemini|OPS|Zain)$/.test(k) ? " lead" : "") + (a && s === "on" && live(k) ? " live" : "");
        i = icon(k); if (k !== "Hub") i.insertBefore(ring(k), i.firstChild);
        n24 = jobsOf(k).filter(function (j) { return j.t > Date.now() - DAY; }).length;
        add(b, i, el("span", "tv-nm", k === "Hub" && small ? "MFA Admin" : name(k)),
          t.length ? el("span", "tv-s", doneN(t) + " of " + t.length + " tasks done") : s === "bad" ? el("span", "tv-s", "Blocked") : s === "off" ? el("span", "tv-s", "Paused") : a && n24 ? el("span", "tv-s", n24 + (n24 === 1 ? " job" : " jobs") + " in 24 h") : null,
          needsYou(k) ? el("span", "tv-w", "Needs you") : null, k === "Zain" && openNeeds().length ? el("span", "tv-w n", String(openNeeds().length)) : null);
        b.title = a ? first(a.data.last_result) || a.title || "" : "Your decisions and deadlines"; b.setAttribute("aria-pressed", sel === k ? "true" : "false");
      });
      Object.keys(heads).forEach(function (g) { if (!groups[g]) { layer.removeChild(heads[g]); delete heads[g]; } });
      order.forEach(function (g) { if (!heads[g]) { heads[g] = el("span", "tv-g", g); layer.appendChild(heads[g]); } });
    }
    function mark() {
      Object.keys(node).forEach(function (k) { var ok = passes(k); if (sel && sel !== "Zain" && ok && k !== sel) ok = edges.some(function (e) { return (e.a === sel && e.b === k) || (e.b === sel && e.a === k); }); node[k].classList.toggle("dim", !ok); node[k].setAttribute("aria-pressed", sel === k ? "true" : "false"); });
      chips.childNodes.forEach(function (b) { if (b.getAttribute && b.getAttribute("data-f")) b.setAttribute("aria-pressed", b.getAttribute("data-f") === filt ? "true" : "false"); });
      if (calm) paint(0);
    }
    // a ring around MFA Admin on wide screens, rows on a phone; nodes glide to a new place
    function place() {
      var full0 = body.clientWidth || 1200, wide = full0 >= 760, i, room = full0 - SIDE_W >= 860; P = {}; W = full0 - (room && sel ? SIDE_W : 0);
      if (small === wide) { small = !wide; st.classList.toggle("small", small); hint(); if (node.Hub) buildMap(); }
      if (view !== "map") return;
      if (wide) {
        Hh = Math.max(540, Math.min(680, W * .56, (win.innerHeight || 900) - (doc.fullscreenElement === st ? 300 : 350))); // the whole stage should fit on one screen
        var cx = W / 2, cy = Hh / 2 - 4, rx = W / 2 - 76, ry = Hh / 2 - 62, S = [], L = 0, px, py, n = 0, mids = [];
        for (i = 0; i <= 720; i++) { var t = -Math.PI / 2 + i / 720 * 2 * Math.PI, x = cx + rx * Math.cos(t), y = cy + ry * Math.sin(t); if (i) L += Math.sqrt((x - px) * (x - px) + (y - py) * (y - py)); S.push([L, x, y]); px = x; py = y; }
        order.forEach(function (g) { n += groups[g].length; });
        var u = L / (n + 1 + .5 * order.length), d = u * .75, at = function (v) { for (var j = 0; j < S.length; j++) if (S[j][0] >= v) return { x: S[j][1], y: S[j][2] }; return { x: cx, y: cy - ry }; };
        P.Hub = { x: cx, y: cy }; P.Zain = { x: cx, y: cy - ry }; P.Gemini = { x: cx - W * .2, y: cy }; P.OPS = { x: cx + W * .2, y: cy };
        order.forEach(function (g) { var a = d; groups[g].forEach(function (k) { P[k] = at(d + u / 2); d += u; }); mids.push([g, at((a + d) / 2)]); d += u * .5; });
        // each group name goes where it has the most room between the ring and the middle
        mids.forEach(function (z) {
          var best = -1, all = Object.keys(P);
          for (var r = .4; r <= .84; r += .04) for (var o = -.3; o <= .3; o += .1) {
            var ex = z[1].x - cx, ey = z[1].y - cy, c = { x: cx + ex * r - ey * o * (rx / ry) * .5, y: cy + ey * r + ex * o * (ry / rx) * .5 }, m = 1e9;
            all.forEach(function (k) { var w = k.indexOf("g:") === 0, dx = Math.max(0, Math.abs(P[k].x - c.x) - (w ? 170 : 135)), dy = Math.max(0, Math.abs(P[k].y + (w ? 0 : 14) - c.y) - (w ? 16 : 54)), v = Math.sqrt(dx * dx + dy * dy); if (k === "Hub") v -= 24; m = Math.min(m, v); });
            m -= Math.abs(o) * 12; if (m > best) { best = m; P["g:" + z[0]] = c; }
          }
          if (!P["g:" + z[0]]) P["g:" + z[0]] = { x: cx + (z[1].x - cx) * .66, y: cy + (z[1].y - cy) * .62 };
        });
      } else {
        P.Zain = { x: W / 2, y: 48 }; P.Hub = { x: W / 2, y: 180 }; P.Gemini = { x: W * .16, y: 180 }; P.OPS = { x: W * .84, y: 180 }; var yy = 302;
        order.forEach(function (g) { P["g:" + g] = { x: W / 2, y: yy }; yy += 62; for (i = 0; i < groups[g].length; i += 3) { var r = groups[g].slice(i, i + 3); r.forEach(function (k, j) { P[k] = { x: W * (r.length === 1 ? .5 : r.length === 2 ? (j ? .7 : .3) : [.17, .5, .83][j]), y: yy }; }); yy += 112; } yy += 4; }); Hh = yy - 34;
      }
      vMap.style.height = Hh + "px";
      var slide = wide && !room && sel && P[sel] ? Math.max(0, Math.min(SIDE_W, P[sel].x + 110 - (full0 - SIDE_W))) : 0; layer.style.transform = cv.style.transform = slide ? "translateX(" + -slide + "px)" : "";
      Object.keys(heads).forEach(function (g) { var p = P["g:" + g]; if (p) heads[g].style.transform = "translate(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px) translate(-50%,-50%)"; });
      if (cv.getContext) { var dpr = Math.min(2, win.devicePixelRatio || 1); cv.width = full0 * dpr; cv.height = Hh * dpr; cv.style.width = full0 + "px"; cv.style.height = Hh + "px"; cv.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0); }
      Object.keys(P).forEach(function (k) { if (!C0[k]) C0[k] = { x: P.Hub.x, y: P.Hub.y }; if (calm) C0[k] = { x: P[k].x, y: P[k].y }; if (calm && node[k]) node[k].style.transform = "translate(" + P[k].x.toFixed(1) + "px," + P[k].y.toFixed(1) + "px)"; });
      if (calm) paint(0);
    }
    function ctl(a, b) { var m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, c = C0.Hub, dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(a.x - c.x) + Math.abs(a.y - c.y) < 2 || Math.abs(b.x - c.x) + Math.abs(b.y - c.y) < 2) { var s = a.x + a.y * 7 < b.x + b.y * 7 ? 1 : -1; return { x: m.x - dy * .1 * s, y: m.y + dx * .1 * s }; } return { x: m.x * .45 + c.x * .55, y: m.y * .45 + c.y * .55 }; }
    function pt(a, c, b, t) { var u = 1 - t; return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }; }
    function paint(now) {
      if (!cv.getContext || !P.Hub || !C0.Hub) return; var x = cv.getContext("2d"), h = C0.Hub; x.clearRect(0, 0, cv.width, Hh + 9); x.lineCap = "round";
      var dimK = function (k) { return node[k] && node[k].classList.contains("dim"); };
      // spokes: a slow tide of light runs out from MFA Admin to every agent that is switched on
      Object.keys(node).forEach(function (k) {
        if (k === "Hub" || W < 600 && !/^(Zain|Gemini|OPS)$/.test(k)) return; var a = C0[k]; if (!a) return;
        x.beginPath(); x.moveTo(h.x, h.y); x.lineTo(a.x, a.y); x.strokeStyle = "rgba(255,255,255," + (dimK(k) ? .04 : .1) + ")"; x.lineWidth = 1; x.stroke();
        if (!calm && statusOf(k) === "on" && live(k) && !dimK(k)) { var f = (now / 2600 + (k.length * 37 % 100) / 100) % 1, o = { x: h.x + (a.x - h.x) * f, y: h.y + (a.y - h.y) * f }; x.beginPath(); x.arc(o.x, o.y, 2.2, 0, 7); x.fillStyle = "rgba(116,198,157," + Math.sin(f * Math.PI) * .9 + ")"; x.fill(); }
      });
      edges.forEach(function (e) {
        var a = C0[e.a], b = C0[e.b]; if (!a || !b) return; var c = ctl(a, b), hot = sel && (e.a === sel || e.b === sel), off = sel ? !hot : dimK(e.a) && dimK(e.b);
        x.beginPath(); x.moveTo(a.x, a.y); x.quadraticCurveTo(c.x, c.y, b.x, b.y); x.lineWidth = Math.min(4, 1.2 + Math.log(1 + e.n) * .7) + (hot ? .8 : 0);
        x.strokeStyle = e.waiting ? "rgba(216,183,105," + (off ? .12 : hot ? 1 : .7) + ")" : "rgba(143,176,220," + (off ? .1 : hot ? 1 : .5) + ")"; x.setLineDash(e.waiting ? [6, 7] : []); x.lineDashOffset = calm ? 0 : -now / 45; x.stroke(); x.setLineDash([]);
      });
      pulses = pulses.filter(function (p) {
        var a = C0[p.a], b = C0[p.b], t = (now - p.t) / p.d; if (!a || !b) return false; if (t >= 1) { hit(p.b); return false; } if (t < 0) return true;
        var c = ctl(a, b), i, o; t = t * t * (3 - 2 * t);
        for (i = 11; i >= 0; i--) { o = pt(a, c, b, Math.max(0, t - i * .016)); x.beginPath(); x.arc(o.x, o.y, (p.big ? 5.5 : 3.6) * (1 - i * .06), 0, 7); x.fillStyle = "rgba(241,214,142," + (1 - i / 12) * (i ? .5 : 1) + ")"; x.fill(); }
        return true;
      });
    }
    function hit(k) { var n = node[k]; if (!n) return; n.classList.remove("hit"); void n.offsetWidth; n.classList.add("hit"); }
    function fly(m, big) { if (view !== "map" || !visible) return; if (calm) { hit(m.b); return; } pulses.push({ a: m.a, b: m.b, t: tick(), d: big ? 1100 : 1900, big: big }); }
    function act(x, big) { if (!x) return; if (x.kind === "msg") fly(x, big); else if (view === "map") hit(x.k); }
    function loop(now) {
      raf = 0; if (!visible || view !== "map") return;
      var f = Math.min(1, (now - (last || now)) / 1000 * 7); last = now;
      Object.keys(P).forEach(function (k) { var c = C0[k] || (C0[k] = { x: P[k].x, y: P[k].y }); c.x += (P[k].x - c.x) * f; c.y += (P[k].y - c.y) * f; if (node[k]) node[k].style.transform = "translate(" + c.x.toFixed(2) + "px," + c.y.toFixed(2) + "px)"; });
      paint(now); raf = win.requestAnimationFrame(loop);
    }
    function run() { if (calm) { paint(0); return; } if (visible && view === "map" && !raf) { last = 0; raf = win.requestAnimationFrame(loop); } }

    // ---------- bottom bar: latest work scrolls by; Replay plays it back ----------
    var playing = false, pos = -1, timer = null, ambT = null;
    function line(x) {
      clear(cap); if (!x) { cap.textContent = "Nothing logged in the last 48 hours."; return; }
      add(cap, el("span", "tv-t", ui.when(new Date(x.t).toISOString())), el("b", "", x.kind === "msg" ? name(x.a) + " to " + (x.b === "Zain" ? "you" : name(x.b)) : name(x.k) + (x.who && key(x.who) === x.k && x.who !== x.k && name(x.k) !== x.who ? " · " + x.who : "")), el("span", "", clip(first(x.text), 220)));
      cap.classList.remove("in"); void cap.offsetWidth; cap.classList.add("in");
    }
    function go(i, big) { pos = Math.max(0, Math.min(feed.length - 1, i)); rng.value = String(pos); line(feed[pos]); act(feed[pos], big); }
    function start() {
      if (view === "day") { playing = true; play.textContent = "Pause"; st.classList.add("rp"); dayPlay(); return; }
      if (!feed.length) return; playing = true; play.textContent = "Pause"; st.classList.add("rp"); if (pos >= feed.length - 1) pos = -1; step();
    }
    function step() { if (!playing) return; if (pos >= feed.length - 1) { stop(); return; } go(pos + 1, true); timer = setTimeout(step, 1150); }
    function stop() { playing = false; clearTimeout(timer); play.textContent = view === "day" ? "Play the day" : "Replay"; st.classList.remove("rp"); }
    function ambient() { // idle: the last day's work keeps passing by, one item every few seconds
      clearTimeout(ambT); if (calm || !win.setTimeout) return;
      ambT = setTimeout(function () { if (!playing && visible && view !== "day" && !(doc.hidden)) { var R = feed.filter(function (x) { return x.t > Date.now() - DAY && (!sel || sel === "Zain" || x.a === sel || x.b === sel || x.k === sel); }); if (R.length) { var x = R[amb++ % R.length]; line(x); act(x, false); } } ambient(); }, 4200);
    }
    function drawBar() {
      st.classList.toggle("nobar", false); play.textContent = playing ? "Pause" : view === "day" ? "Play the day" : "Replay";
      if (view === "day") { rng.max = "1439"; rng.setAttribute("aria-label", "Time of day"); play.disabled = rng.disabled = !dayEvents().length; return; }
      rng.max = String(Math.max(0, feed.length - 1)); rng.setAttribute("aria-label", "Work and messages, last 48 hours"); play.disabled = rng.disabled = !feed.length || view === "lanes";
      if (!playing) { pos = feed.length - 1; rng.value = String(Math.max(0, pos)); line(feed[pos]); }
    }

    // ---------- day: every job on a 24-hour line ----------
    var dayDots = [], dayRaf = 0, nowLine = null, headLine = null;
    function dayEvents() {
      var out = [];
      jobs.forEach(function (j) { var e = et(j.t); if (e.ymd === day) out.push({ min: e.min, k: j.k, text: first(j.text), who: j.who, kind: j.k === "Zain" ? "you" : "job" }); });
      posts.forEach(function (c) { if (c.date !== day || !/^\d\d:\d\d/.test(c.time || "")) return; out.push({ min: +c.time.slice(0, 2) * 60 + +c.time.slice(3, 5), k: "Posts", text: c.platform + ": " + c.title, who: c.platform, kind: c.status === "published" ? "post" : "plan" }); });
      return out.sort(function (a, b) { return a.min - b.min; });
    }
    function drawDay() {
      clear(vDay); dayDots = []; nowLine = headLine = null;
      var ev = dayEvents(), nowMin = day === today ? et(Date.now()).min : day < today ? 1440 : -1, lanes = [], seenL = {}, hd2 = el("div", "tv-dh");
      ev.forEach(function (e) { if (!seenL[e.k]) { seenL[e.k] = 1; lanes.push(e.k); } });
      lanes.sort(function (a, b) { return (a === "Zain" ? 0 : a === "Posts" ? 2 : 1) - (b === "Zain" ? 0 : b === "Posts" ? 2 : 1); });
      var minDay = jobs.length ? et(jobs[0].t).ymd : today, prev = btn("tv-b", "Earlier", function () { setDay(shiftDay(day, -1)); }), next = btn("tv-b", "Later", function () { setDay(shiftDay(day, 1)); });
      prev.disabled = day <= minDay; next.disabled = day >= shiftDay(today, 1);
      var nJobs = ev.filter(function (e) { return e.kind === "job"; }).length, nYou = ev.filter(function (e) { return e.kind === "you"; }).length, nPost = ev.filter(function (e) { return e.k === "Posts"; }).length, due = dues.filter(function (d) { return d.due === day || (day === today && d.due < day); });
      add(hd2, add(el("div", "tv-dn"), prev, el("h4", "", (day === today ? "Today, " : day === shiftDay(today, -1) ? "Yesterday, " : day === shiftDay(today, 1) ? "Tomorrow, " : "") + dayName(day)), next, day !== today ? btn("tv-b", "Today", function () { setDay(today); }) : null),
        el("p", "tv-ds", [nJobs + (nJobs === 1 ? " job" : " jobs") + " by the agents", nYou ? nYou + " of your own actions" : "", nPost ? nPost + (nPost === 1 ? " post" : " posts") + " on the calendar" : ""].filter(Boolean).join(" · ")));
      vDay.appendChild(hd2);
      if (due.length) { var dl = el("div", "tv-due"); dl.appendChild(el("b", "", day === today ? "Yours, due today or late" : "Yours, due this day")); due.slice(0, 4).forEach(function (d) { var b = btn("tv-duc" + (d.due < today ? " late" : ""), clip(d.title, 64), function () { open("Zain"); }); dl.appendChild(b); }); if (due.length > 4) dl.appendChild(el("span", "", "and " + (due.length - 4) + " more")); vDay.appendChild(dl); }
      if (!ev.length) { vDay.appendChild(el("p", "tv-empty", day > today ? "Nothing is on the calendar for this day yet." : "Nothing was logged on this day.")); drawBar(); return; }
      if (small) { // phone: the same day as a list, newest first
        var ul = el("ul", "tv-dl"); ev.slice().reverse().forEach(function (e, i) { var li = el("li", e.kind); li.style.animationDelay = Math.min(i * 22, 500) + "ms"; add(li, el("span", "tv-t", clock(e.min)), el("b", "", e.k === "Posts" ? "Post" : name(e.k)), el("span", "", clip(e.text, 150))); if (by[e.k]) li.appendChild(btn("tv-go", "Open", function () { open(e.k); })); ul.appendChild(li); });
        vDay.appendChild(ul); drawBar(); return;
      }
      var grid = el("div", "tv-dg"), axis = el("div", "tv-ax"), x0 = 0, x1 = 1440, pct = function (m) { return ((m - x0) / (x1 - x0) * 100).toFixed(3) + "%"; };
      for (var h = 0; h <= 24; h += 3) { var tk = el("span", "", h === 24 ? "" : clock(h * 60)); tk.style.left = pct(h * 60); axis.appendChild(tk); }
      add(grid, el("span", "tv-dlab"), axis);
      lanes.forEach(function (k, li) {
        var lab = by[k] ? btn("tv-dlab b", "", function () { open(k); }) : k === "Zain" ? btn("tv-dlab b", "", function () { open("Zain"); }) : el("span", "tv-dlab"), track = el("div", "tv-tr"), list = ev.filter(function (e) { return e.k === k; }), cl = [];
        add(lab, icon(k, "tv-di"), el("span", "", k === "Posts" ? "Posts going out" : k === "Hub" ? "MFA Admin" : name(k)), el("em", "", String(list.length)));
        list.forEach(function (e) { var c = cl[cl.length - 1]; if (c && e.min - c.to <= 14 && c.kind === e.kind) { c.items.push(e); c.to = e.min; } else cl.push({ from: e.min, to: e.min, kind: e.kind, items: [e] }); });
        cl.forEach(function (c) {
          var mid = (c.from + c.to) / 2, d = btn("tv-dot " + c.kind + (c.items.length > 1 ? " many" : ""), c.items.length > 1 ? String(c.items.length) : "", function () { stop(); rng.value = String(Math.round(mid)); pin(c, k); });
          d.style.left = pct(mid); d.style.animationDelay = Math.min(900, Math.round(mid / 1440 * 900)) + "ms"; d.title = clock(c.from) + " · " + c.items[0].text; d.setAttribute("aria-label", (k === "Posts" ? "Post" : name(k)) + ", " + clock(c.from) + ": " + c.items[0].text);
          if (nowMin >= 0 && mid > nowMin) d.classList.add("later"); track.appendChild(d); dayDots.push({ min: mid, el: d, c: c, k: k });
        });
        track.style.animationDelay = li * 40 + "ms"; add(grid, lab, track);
      });
      var over = el("div", "tv-ov"); if (nowMin >= 0 && nowMin < 1440) { nowLine = add(el("i", "tv-now"), el("span", "", "Now " + clock(nowMin))); nowLine.style.left = pct(nowMin); over.appendChild(nowLine); }
      headLine = el("i", "tv-head"); headLine.hidden = true; over.appendChild(headLine); add(grid, el("span", "tv-dlab"), over); vDay.appendChild(grid);
      dayDots.sort(function (a, b) { return a.min - b.min; }); drawBar(); rng.value = String(nowMin >= 0 && nowMin < 1440 ? nowMin : 1439);
      var lastD = dayDots.filter(function (d) { return nowMin < 0 || d.min <= nowMin; }).pop(); if (lastD) pin(lastD.c, lastD.k, true); else line(null);
    }
    function pin(c, k, quiet) {
      dayDots.forEach(function (d) { d.el.classList.toggle("on", d.c === c); }); clear(cap);
      add(cap, el("span", "tv-t", clock(c.from) + (c.to > c.from ? " to " + clock(c.to) : "")), el("b", "", k === "Posts" ? c.items[0].who : name(k)), el("span", "", clip(c.items[0].text, 200) + (c.items.length > 1 ? "  (and " + (c.items.length - 1) + " more)" : "")));
      if (!quiet) { cap.classList.remove("in"); void cap.offsetWidth; cap.classList.add("in"); }
    }
    function dayAt(min, show) { // the playhead: everything before it is lit
      if (!headLine) return; headLine.hidden = false; headLine.style.left = (min / 1440 * 100).toFixed(3) + "%"; var cur = null;
      dayDots.forEach(function (d) { var lit = d.min <= min; d.el.classList.toggle("unlit", !lit); if (lit) cur = d; });
      if (show && cur) pin(cur.c, cur.k, true);
    }
    function dayPlay() {
      if (!dayDots.length || calm) { stop(); return; }
      var end = day === today ? et(Date.now()).min : 1439, from = Math.max(0, dayDots[0].min - 40), t0 = tick(), dur = 9000, lastPin = null;
      if (+rng.value < end - 5 && +rng.value > from) from = +rng.value;
      (function stepDay() {
        if (!playing || view !== "day") return; var f = Math.min(1, (tick() - t0) / dur), m = from + (end - from) * f; rng.value = String(Math.round(m)); dayAt(m, false);
        var cur = dayDots.filter(function (d) { return d.min <= m; }).pop(); if (cur && cur !== lastPin) { lastPin = cur; pin(cur.c, cur.k); cur.el.classList.remove("pop"); void cur.el.offsetWidth; cur.el.classList.add("pop"); }
        if (f < 1) dayRaf = win.requestAnimationFrame(stepDay); else { stop(); headLine.hidden = true; dayDots.forEach(function (d) { d.el.classList.remove("unlit"); }); }
      })();
    }
    function setDay(d) { stop(); day = d; drawDay(); }

    // ---------- lanes: everyone sorted by what they need ----------
    var LANES = [["needs", "Needs you", "Answer here or open the agent"], ["work", "Working", "Ran in the last 24 hours"], ["bad", "Blocked", "Cannot move yet"], ["quiet", "Quiet", "On, but no run in 24 hours"], ["off", "Paused", "Switched off"]];
    function laneOf(k) { var s = statusOf(k); return s === "off" ? "off" : needsYou(k) ? "needs" : s === "bad" ? "bad" : ran24(k) ? "work" : "quiet"; }
    function drawLanes() {
      var old = {}, keys = Object.keys(by).filter(passes); if (!calm) vLanes.querySelectorAll("div.tv-card").forEach(function (c) { old[c.getAttribute("data-k")] = c.getBoundingClientRect(); });
      clear(vLanes); var wrap = el("div", "tv-ln");
      LANES.forEach(function (L) {
        var list = keys.filter(function (k) { return laneOf(k) === L[0]; }).sort(function (a, b) { return (lastRun(b) || 0) - (lastRun(a) || 0); }); if (!list.length && /^(bad|off)$/.test(L[0])) return;
        var col = el("section", "tv-col " + L[0]); add(col, add(el("div", "tv-ch"), el("h4", "", L[1]), el("b", "", String(list.length)), el("span", "", L[2])));
        if (!list.length) col.appendChild(el("p", "tv-empty", L[0] === "needs" ? "Nothing needs you." : "No one here."));
        list.forEach(function (k) {
          var a = by[k], c = el("div", "tv-card" + (live(k) && statusOf(k) === "on" ? " live" : "")), t = lastRun(k), nd = openNeeds(k), head = btn("tv-ck", "", function () { open(k); }); c.setAttribute("data-k", k);
          add(head, icon(k, "tv-di"), add(el("span", "tv-cn"), el("b", "", name(k)), el("em", "", (isNaN(t) ? "No run logged" : "Ran " + ago(t)) + (a.data.next_run && statusOf(k) !== "off" ? " · Next: " + clip(first(a.data.next_run), 40) : ""))));
          add(c, head, L[0] === "needs" && !nd.length ? el("p", "tv-cw", clip(first(a.data.needs_zain), 170)) : L[0] !== "needs" ? el("p", "tv-cl", clip(first(a.data.last_result) || a.title || "", 150)) : null);
          if (L[0] === "needs" && nd.length) { c.appendChild(decision(nd[0], true)); if (nd.length > 1) c.appendChild(btn("tv-go", "and " + (nd.length - 1) + " more for " + name(k), function () { open(k); })); }
          col.appendChild(c);
        });
        wrap.appendChild(col);
      });
      vLanes.appendChild(wrap);
      if (!calm) vLanes.querySelectorAll("div.tv-card").forEach(function (c, i) { // cards slide from where they were
        var o = old[c.getAttribute("data-k")], n = c.getBoundingClientRect(); if (!o || !c.animate) { c.style.animationDelay = Math.min(i * 28, 420) + "ms"; c.classList.add("new"); return; }
        if (Math.abs(o.left - n.left) + Math.abs(o.top - n.top) > 2) c.animate([{ transform: "translate(" + (o.left - n.left) + "px," + (o.top - n.top) + "px)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
      });
    }

    // ---------- a decision card: one tap answers it, with ten seconds to undo ----------
    function decision(n, compact) {
      var c = el("div", "tv-dc" + (compact ? " sm" : "")), acts = el("div", "tv-da"), own = el("div", "tv-own"), ta = el("textarea"), msg = el("span", "tv-note");
      if (!compact) add(c, add(el("div", "tv-dm"), el("b", "", name(n.k)), el("span", "", n.created_at ? "asked " + ago(ms(n.created_at)) : "")));
      c.appendChild(ui.rich(n.title, { head: true }));
      if (n.detail && !compact) c.appendChild(ui.rich(n.detail));
      function answer(text) {
        c.classList.add("done"); clear(acts); own.hidden = true; add(acts, el("span", "tv-ok", "Your answer: " + text));
        ui.toast("Answered: " + clip(text, 60), { secs: 10, ok: true,
          onUndo: function () { c.classList.remove("done"); chipsIn(); },
          onGo: function (keep) { ui.post("/api/hub/answer", { kind: "need", id: n.id, answer: text }, keep).then(function () { n.answer = text; n.status = "new"; fly({ a: "Zain", b: n.k }, true); setTimeout(redraw, calm ? 0 : 500); })
            .catch(function (e) { c.classList.remove("done"); chipsIn(); msg.className = "tv-note err"; msg.textContent = "Not saved (" + e.message + "). Try again."; }); } });
      }
      function chipsIn() {
        clear(acts); (n.suggestions || []).forEach(function (s, i) { acts.appendChild(btn("tv-a" + (i ? "" : " main"), s, function () { answer(s); })); });
        acts.appendChild(btn("tv-a line", (n.suggestions || []).length ? "Other answer" : "Write your answer", function () { own.hidden = !own.hidden; if (!own.hidden) ta.focus(); }));
      }
      ta.rows = 2; ta.maxLength = 2000; ta.placeholder = "Your answer"; ta.setAttribute("aria-label", "Your answer"); own.hidden = true;
      add(own, ta, btn("tv-send", "Send answer", function () { var v = ta.value.trim(); if (v) answer(v); else ta.focus(); }));
      chipsIn(); add(c, acts, own, msg); return c;
    }

    // ---------- the side panel: one agent, or your own inbox ----------
    function sec(h, x, cls) { return add(el("div", "tv-sec" + (cls ? " " + cls : "")), el("h4", "", h), x); }
    function open(k) {
      sel = k; inbox.setAttribute("aria-pressed", k === "Zain" ? "true" : "false");
      if (!k) { side.classList.remove("in"); st.classList.remove("open"); setTimeout(function () { if (!sel) side.hidden = true; }, calm ? 0 : 280); mark(); place(); return; }
      var home = small ? doc.body : body; if (side.parentNode !== home) home.appendChild(side); side.classList.toggle("sheet", small);
      drawSide(k); side.hidden = false; void side.offsetWidth; side.classList.add("in"); st.classList.add("open"); mark(); place();
      if (k !== "Zain" && by[k]) { to.value = k; hint(); drawQuick(); }
    }
    function week(k) { // jobs per day, last 7 days
      var w = el("div", "tv-wk"), n = [], max = 1, i; for (i = 6; i >= 0; i--) { var d = shiftDay(today, -i), c = jobsOf(k).filter(function (j) { return et(j.t).ymd === d; }).length; n.push([d, c]); max = Math.max(max, c); }
      n.forEach(function (x, j) { var col = el("span", "tv-wc" + (x[1] ? "" : " z")), b2 = el("i"); b2.style.height = Math.max(3, Math.round(x[1] / max * 34)) + "px"; b2.style.animationDelay = j * 45 + "ms"; col.title = dayName(x[0]) + ": " + x[1] + (x[1] === 1 ? " job" : " jobs"); add(col, b2, el("em", "", dayName(x[0]).slice(0, 1))); w.appendChild(col); });
      return w;
    }
    function drawSide(k) {
      var a = by[k], x = clear(side), hd3 = el("div", "tv-sh"), cl = btn("tv-x", "Close", function () { var n = node[k]; open(null); if (n && view === "map") n.focus(); }), sc = el("div", "tv-sc"), s = statusOf(k), t = tasksOf(k), nd = openNeeds(k);
      add(hd3, icon(k, "tv-di big"), add(el("div", "tv-st"), el("h3", "", k === "Zain" ? "Waiting for you" : name(k)), el("p", "", a ? a.title || "" : "Decisions to make and deadlines that are yours")), cl); add(x, hd3, sc);
      if (k === "Zain") {
        if (!nd.length && !dues.length) sc.appendChild(el("p", "tv-empty", "Nothing is waiting for you."));
        if (nd.length) { var dw = el("div", "tv-dcs"); nd.forEach(function (n) { dw.appendChild(decision(n)); }); sc.appendChild(sec("Decisions (" + nd.length + ")", dw)); }
        var more = Object.keys(by).filter(function (w) { return needsYou(w) && !openNeeds(w).length; });
        if (more.length) { var ml0 = el("div", "tv-dcs"); more.forEach(function (w) { var c = el("div", "tv-dc"); add(c, add(el("div", "tv-dm"), el("b", "", name(w))), ui.rich(by[w].data.needs_zain), add(el("div", "tv-da"), btn("tv-a line", "Open " + name(w), function () { open(w); }))); ml0.appendChild(c); }); sc.appendChild(sec("Agents waiting on you (" + more.length + ")", ml0)); }
        if (dues.length) { var ul0 = el("ul", "tv-du"); dues.forEach(function (d) { ul0.appendChild(dueRow(d)); }); sc.appendChild(sec("Your deadlines, next 7 days (" + dues.length + ")", ul0)); }
        return;
      }
      var meta = el("div", "tv-mt"), lr = lastRun(k); add(meta, el("span", "tv-pill " + s, s === "bad" ? "Blocked" : s === "off" ? "Paused" : live(k) ? "Working now" : "On"), el("span", "", isNaN(lr) ? "No run logged yet" : "Last ran " + ago(lr)), a.data.next_run && s !== "off" ? el("span", "", "Next: " + first(a.data.next_run)) : null);
      add(sc, meta, sec("Jobs per day, last 7 days", week(k), "wk"));
      if (nd.length) { var dw2 = el("div", "tv-dcs"); nd.forEach(function (n) { dw2.appendChild(decision(n)); }); sc.appendChild(sec("Needs your answer", dw2, "gold")); }
      else if (needsYou(k)) sc.appendChild(sec("Needs you", ui.rich(a.data.needs_zain), "gold"));
      if (a.data.now) sc.appendChild(sec("Now", el("p", "", a.data.now)));
      if (t.length) { var ul = el("ul", "tv-tk"); t.forEach(function (j) { add(ul, add(el("li", j.s || "todo"), el("span", "", j.t), el("em", "", j.s === "done" ? "Done" : (j.s === "late" ? "Late, was due " : j.s === "doing" ? "Working on it, due " : "Due ") + (j.due || "")))); }); sc.appendChild(sec("Tasks, " + doneN(t) + " of " + t.length + " done", ul)); }
      if (a.data.last_result) sc.appendChild(sec("Last output", ui.rich(a.data.last_result)));
      if (a.data.next_steps) sc.appendChild(sec("Next steps", ui.rich(a.data.next_steps)));
      var jl = jobsOf(k).slice(-5).reverse(); if (jl.length) { var ulj = el("ul", "tv-ms"); jl.forEach(function (j) { add(ulj, add(el("li", "job"), ui.lt("span", "", clip(j.text, 260)), el("em", "", ui.when(new Date(j.t).toISOString()) + (j.who !== k ? " · " + j.who : "")))); }); sc.appendChild(sec("Latest jobs", ulj)); }
      var ml = msgs.filter(function (m) { return m.a === k || m.b === k; }).slice(-8).reverse();
      if (ml.length) { var ulm = el("ul", "tv-ms"); ml.forEach(function (m) { add(ulm, add(el("li", m.a === k ? "out" : "in"), el("b", "", m.a === k ? "To " + (m.b === "Zain" ? "you" : name(m.b)) : "From " + (m.a === "Zain" ? "you" : name(m.a))), ui.lt("span", "", m.text), el("em", "", ui.when(new Date(m.t).toISOString()) + (m.status === "new" ? ", not read yet" : "")))); }); sc.appendChild(sec("Messages", ulm)); }
      sc.appendChild(sec("Schedule", el("p", "", a.data.schedule || "Not scheduled")));
      var foot = el("div", "tv-wr"); add(foot, btn("tv-send", "Write to " + name(k), function () { to.value = k; hint(); drawQuick(); if (small) open(null); input.focus(); if (input.scrollIntoView) input.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); }),
        btn("tv-a line", "Ask for an update", function () { fill("Send me a short status update: what is done, what is next and what you need from me.", k); if (small) open(null); })); x.appendChild(foot);
    }
    function dueRow(d) {
      var li = el("li", d.due < today ? "late" : ""), acts = el("span", "tv-da"), a = d.link && ui.link ? ui.link(d.link, "Open") : null;
      var done = btn("tv-a", "Mark done", function () {
        li.classList.add("done"); ui.toast("Done: " + clip(d.title, 60), { secs: 10, ok: true, onUndo: function () { li.classList.remove("done"); },
          onGo: function (keep) { ui.post("/api/hub/status", { type: "deadline", id: String(d.id), status: "done" }, keep).then(function () { d.status = "done"; dues = dues.filter(function (z) { return z !== d; }); redraw(); }).catch(function () { li.classList.remove("done"); }); } });
      });
      add(acts, a, done); add(li, el("em", "", d.due < today ? "Late, was due " + ui.fmtD(d.due) : d.due === today ? "Due today" : "Due " + ui.fmtD(d.due)), el("span", "", d.title), d.action ? el("small", "", d.action) : null, acts); return li;
    }

    // ---------- views ----------
    function show(v) {
      stop(); view = v; store("hubTeamView", v); st.setAttribute("data-view", v);
      VIEWS.forEach(function (x) { segB[x[0]].setAttribute("aria-selected", x[0] === v ? "true" : "false"); });
      vMap.hidden = v !== "map"; vDay.hidden = v !== "day"; vLanes.hidden = v !== "lanes";
      if (v === "map") { place(); run(); } else if (v === "day") drawDay(); else drawLanes();
      drawBar();
    }
    function redraw() { // same data, everything drawn again (after an answer, a message or a refresh)
      drawSummary(); drawTo(); buildMap(); mark(); place();
      if (view === "day") drawDay(); else if (view === "lanes") drawLanes(); drawBar();
      if (sel && !(side.querySelector("textarea") && side.querySelector("textarea").value)) { if (sel === "Zain" || by[sel]) drawSide(sel); else open(null); }
    }
    function update(p) {
      load(p); var fresh = msgs.filter(function (m) { return !seen[m.t + m.a + m.b]; }); msgs.forEach(function (m) { seen[m.t + m.a + m.b] = 1; });
      today = et(Date.now()).ymd; redraw();
      if (firstLoad) { firstLoad = false; var nT = jobs.filter(function (j) { return j.k !== "Zain" && et(j.t).ymd === today; }).length; if (nT < 3 && et(Date.now()).min < 8 * 60) day = shiftDay(today, -1); if (!picked && (body.clientWidth || 1200) < 760) view = "lanes"; show(view); run(); ambient(); } else if (!playing) fresh.slice(-6).forEach(function (m, i) { setTimeout(function () { fly(m, true); }, i * 500); });
    }

    // ---------- keys, size, visibility ----------
    function esc(e) { if (e.key === "Escape" && sel && !doc.fullscreenElement) { var n = node[sel]; open(null); if (n && view === "map") n.focus(); } }
    st.addEventListener("keydown", esc); side.addEventListener("keydown", function (e) { if (!st.contains || !st.contains(side)) esc(e); });
    if (doc.addEventListener) {
      doc.addEventListener("keydown", function (e) { var t = e.target, typing = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ""); if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); input.focus(); } });
      doc.addEventListener("fullscreenchange", function () { full.textContent = doc.fullscreenElement ? "Exit full screen" : "Full screen"; setTimeout(place, 60); });
    }
    var rz = 0; win.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { var was = small; place(); if (was !== small) { if (view === "day") drawDay(); if (sel) open(null); } }, 120); });
    if (win.IntersectionObserver) new win.IntersectionObserver(function (z) { visible = z[z.length - 1].isIntersecting; if (visible) run(); }).observe(body);
    if (win.setInterval) win.setInterval(function () { if (nowLine && day === today) { var m = et(Date.now()).min; nowLine.style.left = (m / 1440 * 100).toFixed(3) + "%"; nowLine.firstChild.textContent = "Now " + clock(m); } }, 30000);

    return { update: update };
  }

  window.HubTeam = { mount: mount };
})();
