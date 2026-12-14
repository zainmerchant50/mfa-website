/* MFA Hub · My leads (read-only partner view, Zain 2026-12-14). Loads /api/hub/myleads only. */
(function () {
  "use strict";
  var TZ = "America/New_York", DAY = 864e5, Q = new URLSearchParams(location.search), AS = Q.get("as");
  function $(id) { return document.getElementById(id); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined && x !== null) e.textContent = String(x); return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) { var k = arguments[i]; if (k === null || k === undefined || k === false) continue; p.appendChild(typeof k === "string" ? document.createTextNode(k) : k); } return p; }
  function ms(v) { var t = v ? Date.parse(v) : NaN; return isNaN(t) ? null : t; }
  function ymd(t) { return new Date(t).toLocaleDateString("en-CA", { timeZone: TZ }); }
  function cal(t) { return Math.max(0, Math.round((Date.parse(ymd(Date.now())) - Date.parse(ymd(t))) / DAY)); }
  function fmt(t) { return new Date(t).toLocaleString("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  function ago(n) { return n === 0 ? "today" : n === 1 ? "yesterday" : n + " days ago"; }
  function dd(n) { return n === 0 ? "today" : n + (n === 1 ? " day" : " days"); }
  function safe(u) { try { var x = new URL(u); return x.protocol === "https:" && /(^|\.)drive\.google\.com$/.test(x.hostname) ? x.href : null; } catch (e) { return null; } }
  var STAGE = { new: "New", drafted: "Reply drafted", sent: "Sent · waiting on them", won: "Client", lost: "Lost", closed: "Closed", "docs-requested": "Documents requested" };

  function render(d) {
    var L = d.leads || [], now = Date.now();
    $("who").textContent = (d.partner || "") + " · leads view" + (AS ? " (preview)" : "");
    var open = L.filter(function (x) { return (x.state || "open") !== "closed"; });
    var c = $("cnt"); c.textContent = String(open.length); c.hidden = false;
    var lastC = function (x) { var a = ms(x.last_in_at), o = ms(x.last_out_at); return a === null ? o : o === null ? a : Math.max(a, o); };
    var theyLast = function (x) { var a = ms(x.last_in_at), o = ms(x.last_out_at); return a !== null && (o === null || a > o); };
    var wait = function (x) { var a = ms(x.last_in_at), o = ms(x.last_out_at); return o === null || (a !== null && a >= o) ? null : cal(o); };
    var k = $("kpis"); k.textContent = "";
    [["Open leads", open.length, (L.length - open.length) + " closed"], ["Waiting on them 2+ days", open.filter(function (x) { var w = wait(x); return w !== null && w >= 2; }).length, "no reply since our last email"], ["Our move", open.filter(theyLast).length, "they wrote last"]]
      .forEach(function (v) { var b = el("div", "kpi"); add(b, el("div", "l", v[0]), el("div", "v", v[1]), el("div", "s", v[2])); k.appendChild(b); });
    var host = $("leads"); host.textContent = "";
    if (!L.length) { host.appendChild(el("p", "muted", "No leads assigned to you right now.")); return; }
    var wrap = el("div", "tw"), t = el("table"), th = el("thead"), tr = el("tr"), tb = el("tbody");
    ["Name", "Open / closed", "Work they need", "Stage", "Handled by", "Last communicated", "Days no response", "Last follow-up", "Drive folder", "Emails"].forEach(function (h) { tr.appendChild(el("th", "", h)); });
    th.appendChild(tr); t.appendChild(th);
    L.slice().sort(function (a, b) { var oa = (a.state || "open") !== "closed", ob = (b.state || "open") !== "closed"; if (oa !== ob) return oa ? -1 : 1; return (lastC(b) || 0) - (lastC(a) || 0); }).forEach(function (x) {
      var r = el("tr"), isOpen = (x.state || "open") !== "closed", lc = lastC(x), w = wait(x), du = safe(x.drive_url);
      var n = el("td", "nw"); add(n, el("b", "", x.full_name || x.first_name || "(no name)")); if (x.email) add(n, el("div", "muted", x.email));
      var lcd = el("td", "nw"); if (lc === null) lcd.textContent = "—"; else add(lcd, el("div", "", ago(cal(lc))), el("div", "muted", (theyLast(x) ? "they wrote · " : "we wrote · ") + fmt(lc)));
      var wd = el("td", "nw"); if (w === null) { if (theyLast(x)) wd.appendChild(el("span", "pill g-waiting", "Our move")); else wd.textContent = "—"; } else { var s = el("span", w >= 2 ? "bad" : "", dd(w)); wd.appendChild(s); }
      var dr = el("td", "nw"); if (du) { var a = el("a", "ext", "Folder ↗"); a.href = du; a.target = "_blank"; a.rel = "noopener noreferrer"; dr.appendChild(a); } else dr.textContent = "—";
      var gm = el("td", "nw"), pe = String(d.partnerEmail || "");
      if (x.email && /^[^@\s]+@[^@\s]+$/.test(pe)) { var g = el("a", "ext", "Gmail ↗"); g.href = "https://mail.google.com/mail/?authuser=" + encodeURIComponent(pe) + "#search/" + encodeURIComponent("from:" + x.email + " OR to:" + x.email + " OR cc:" + x.email); g.target = "_blank"; g.rel = "noopener noreferrer"; g.title = "Opens these emails in your own Gmail (" + pe + ")"; gm.appendChild(g); } else gm.textContent = "—";
      add(r, n, add(el("td", "nw"), el("span", "pill " + (isOpen ? "g-open" : "g-closed"), isOpen ? "Open" : "Closed")), el("td", "ww", x.work || x.topic || ""),
        add(el("td", "nw"), el("span", "pill", STAGE[x.status] || String(x.status || "—").replace(/_/g, " "))), el("td", "nw", x.handler || ""), lcd, wd,
        el("td", "nw", x.last_followup_at ? fmt(ms(x.last_followup_at)) : "—"), dr, gm);
      if (!isOpen) r.className = "muted";
      tb.appendChild(r);
    });
    t.appendChild(tb); wrap.appendChild(t); host.appendChild(wrap);
  }
  function load() {
    var s = $("hubStatus"); s.textContent = "Loading…";
    fetch("/api/hub/myleads" + (AS ? "?as=" + encodeURIComponent(AS) : ""), { credentials: "same-origin", headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { render(d); s.textContent = "Updated " + new Date().toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }) + " ET"; })
      .catch(function (e) { s.textContent = "Couldn't load (" + e.message + ")"; });
  }
  $("refresh").addEventListener("click", load);
  load();
})();
