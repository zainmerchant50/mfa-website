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
  function post(path, body) {
    return fetch(path, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-MFA-Hub": "1" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || "HTTP " + r.status); return j; }); });
  }
  function thread(lead, list, onCount) {
    var box = el("div", "thread"), ul = el("ul", "th-list");
    var draw = function () { ul.textContent = ""; if (!list.length) ul.appendChild(el("li", "muted", "No messages yet. Ask a question or leave an update for Zain and the Hub."));
      list.forEach(function (c) { var li = el("li"); add(li, el("div", "th-h", (c.author || "Zain") + " · " + fmt(ms(c.created_at))), el("div", "th-b", c.body));
        if (c.agent_note) add(li, el("div", "th-a", "Hub reply: " + c.agent_note)); else if (c.status === "new") add(li, el("div", "muted", "Waiting for the Hub to pick it up"));
        ul.appendChild(li); }); onCount(list.length); };
    var ta = el("textarea", "fld"); ta.rows = 2; ta.placeholder = "Message Zain and the Hub about " + (lead.full_name || lead.first_name || "this lead") + "…"; ta.setAttribute("aria-label", "Message");
    var msg = el("span", "st-msg"), b = el("button", "btn-s", "Send"); b.type = "button";
    b.addEventListener("click", function () { var v = ta.value.trim(); if (!v) return; b.disabled = true; msg.textContent = "Sending…";
      post("/api/hub/thread", { lead_id: String(lead.id), body: v }).then(function (j) { list.push(j.comment); ta.value = ""; draw(); msg.textContent = "Sent ✓"; })
        .catch(function (e) { msg.textContent = "Not sent (" + e.message + ")"; }).then(function () { b.disabled = false; }); });
    draw(); add(box, ul, ta, add(el("div", "th-f"), b, msg)); return box;
  }
  var STAGE = { new: "New", drafted: "Reply drafted", sent: "Sent · waiting on them", reviewing: "With us · reviewing", won: "Client", lost: "Lost", closed: "Closed", "docs-requested": "Documents requested" };

  function render(d) {
    var L = d.leads || [], now = Date.now();
    $("who").textContent = (d.partner || "") + " · leads view" + (AS ? " (preview)" : "");
    var open = L.filter(function (x) { return (x.state || "open") !== "closed"; });
    var c = $("cnt"); c.textContent = String(open.length); c.hidden = false;
    var lastC = function (x) { var a = ms(x.last_in_at), o = ms(x.last_out_at); return a === null ? o : o === null ? a : Math.max(a, o); };
    var theyLast = function (x) { var a = ms(x.last_in_at), o = ms(x.last_out_at); return a !== null && (o === null || a > o); };
    var wait = function (x) { if (x.status === "reviewing" || x.status === "won") return null; var a = ms(x.last_in_at), o = ms(x.last_out_at); return o === null || (a !== null && a >= o) ? null : cal(o); };
    var k = $("kpis"); k.textContent = "";
    [["Open leads", open.length, (L.length - open.length) + " closed"], ["Waiting on them 2+ days", open.filter(function (x) { var w = wait(x); return w !== null && w >= 2; }).length, "no reply since our last email"], ["Our move", open.filter(theyLast).length, "they wrote last"]]
      .forEach(function (v) { var b = el("div", "kpi"); add(b, el("div", "l", v[0]), el("div", "v", v[1]), el("div", "s", v[2])); k.appendChild(b); });
    var host = $("leads"); host.textContent = "";
    if (!L.length) { host.appendChild(el("p", "muted", "No leads assigned to you right now.")); }
    var grid = el("div", "ml-grid ml-rows");
    L.slice().sort(function (a, b) { var oa = (a.state || "open") !== "closed", ob = (b.state || "open") !== "closed"; if (oa !== ob) return oa ? -1 : 1; return (lastC(b) || 0) - (lastC(a) || 0); }).forEach(function (x) {
      var isOpen = (x.state || "open") !== "closed", lc = lastC(x), w = wait(x), du = safe(x.drive_url), pe = String(d.partnerEmail || "");
      var c = el("article", "ml-card wide" + (isOpen ? "" : " closed")); c.id = "lead-" + x.id;
      // header: name + open/closed, then email, then stage
      var head = el("div", "ml-top"), nm = el("div", "ml-name");
      add(nm, el("b", "", x.full_name || x.first_name || "(no name)"), el("span", "pill " + (isOpen ? "g-open" : "g-closed"), isOpen ? "Open" : "Closed"));
      add(head, nm, x.email ? el("div", "ml-mail", x.email) : null, el("div", "ml-stage", STAGE[x.status] || String(x.status || "—").replace(/_/g, " ")));
      // details: one label/value row each, aligned
      var dlA = el("dl", "ml-dl"), dlB = el("dl", "ml-dl"), dl = dlA, cwCol = null;
      var row = function (l, v) { if (v === null || v === undefined || v === "") return; add(dl, el("dt", "", l), add(el("dd"), v instanceof Node ? v : document.createTextNode(String(v)))); };
      row("Work", x.work || x.topic || "—");
      row("Next step", x.next_step ? x.next_step + (x.next_due ? " · by " + new Date(x.next_due + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "") : "—");
      var its = (d.items || []).filter(function (i) { return i.lead_id === x.id; });
      if (x.el_status || x.el_url || its.length) {
        var cw = el("div", "cw-box"), EL = { draft: "Engagement letter drafted", sent: "Engagement letter sent · not signed", signed: "Engagement letter signed" }, KIND = { doc: "Docs", deliverable: "Deliver", deadline: "Deadline" };
        if (x.el_status) cw.appendChild(el("span", "pill " + (x.el_status === "signed" ? "g-done" : "g-pending"), EL[x.el_status] || x.el_status)); var elu = safe(x.el_url); if (elu) { var ea = el("a", "el-link", " Open engagement letter" + (x.el_label ? " (" + x.el_label + ")" : "") + " ↗"); ea.href = elu; ea.target = "_blank"; ea.rel = "noopener"; cw.appendChild(ea); }
        var ul = el("ul", "cw-list"); its.forEach(function (i) { var late = i.status === "open" && i.due && i.due < ymd(Date.now()); var li = el("li", i.status === "done" ? "done" : "");
          add(li, el("span", "tick ro", i.status === "done" ? "✓" : ""), el("span", "k", KIND[i.kind] || i.kind), el("span", "t", i.title), i.due ? el("span", late ? "due bad" : "due", (late ? "overdue · " : "") + new Date(i.due + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric" })) : null); ul.appendChild(li); });
        cw.appendChild(ul); cwCol = add(el("div", "ml-col"), el("div", "ml", "Client work"), cw);
      }
      dl = dlB;
      row("Last contact", lc === null ? "—" : ago(cal(lc)) + (theyLast(x) ? " · they wrote last" : " · we wrote last"));
      row("Waiting", w === null ? (x.status === "reviewing" ? el("span", "pill g-ours", "On us · reviewing their documents") : theyLast(x) ? el("span", "pill g-ours", "On us · reply needed") : "—") : el("span", "wait-them", "On them · " + dd(w)));
      row("Follow-up", x.last_followup_at ? fmt(ms(x.last_followup_at)) : "—");
      row("Handled by", x.handler || "—");
      // actions
      var TH = (d.thread || []).filter(function (t) { return t.item_ref === "lead:" + x.id; }), tb = el("button", "btn-s line", ""), tw = el("div", "ml-t"); tb.type = "button"; tw.hidden = true;
      var setCount = function (k) { tb.textContent = k ? "💬 Thread (" + k + ")" : "💬 Message"; }; setCount(TH.length);
      tb.addEventListener("click", function () { if (!tw.firstChild) tw.appendChild(thread(x, TH, setCount)); tw.hidden = !tw.hidden; });
      var ev = (d.events || []).filter(function (e) { return e.lead_id === x.id; }), ab = null, aw = null;
      if (ev.length) { aw = el("ul", "act-list"); aw.hidden = true; ev.forEach(function (e) { add(aw.appendChild(el("li")), el("span", "act-t", fmt(ms(e.at))), el("b", "", e.who || ""), el("span", "", e.what)); });
        ab = el("button", "btn-s line", "Activity (" + ev.length + ")"); ab.type = "button"; ab.addEventListener("click", function () { aw.hidden = !aw.hidden; }); }
      var acts = el("div", "ml-act"); add(acts, tb, ab);
      if (du) { var a = el("a", "ext", "Drive ↗"); a.href = du; a.target = "_blank"; a.rel = "noopener noreferrer"; acts.appendChild(a); }
      if (x.email && /^[^@\s]+@[^@\s]+$/.test(pe)) { var g = el("a", "ext", "Gmail ↗"); g.href = "https://mail.google.com/mail/?authuser=" + encodeURIComponent(pe) + "#search/" + encodeURIComponent("from:" + x.email + " OR to:" + x.email + " OR cc:" + x.email); g.target = "_blank"; g.rel = "noopener noreferrer"; g.title = "Emails with this client in your Gmail"; acts.appendChild(g); }
      add(c, add(el("div", "ml-col"), head, dlA), cwCol || add(el("div", "ml-col"), el("div", "ml", "Client work"), el("div", "muted", "Nothing listed yet")), add(el("div", "ml-col"), dlB), acts, tw, aw);
      grid.appendChild(c);
    });
    host.appendChild(grid);
    // upcoming dates on his clients (next 45 days + overdue)
    var du2 = $("due"); if (du2) { du2.textContent = ""; var today = ymd(Date.now()), lim = ymd(Date.now() + 45 * DAY), byL = {}; L.forEach(function (l) { byL[l.id] = l; });
      var up = (d.items || []).filter(function (i) { return i.status === "open" && i.due && i.due <= lim; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; });
      if (!up.length) du2.appendChild(el("p", "muted", "Nothing due in the next 45 days."));
      else { var ul2 = el("ul", "due-list due-t"), TY = { deliverable: ["We deliver", "ty-us"], doc: ["Docs from client", "ty-them"], deadline: ["Deadline", "ty-dl"] }, ELs = { draft: "engagement letter drafted", sent: "engagement letter sent, not signed", signed: "engagement letter signed" };
        add(ul2.appendChild(el("li", "due-hd")), el("span", "", "When"), el("span", "", "Type"), el("span", "", "Client"), el("span", "", "What's due"), el("span", "", "Who"));
        up.forEach(function (i) { var late = i.due < today, Lx = byL[i.lead_id] || {}, li = el("li", late ? "late" : ""), n = Math.round((Date.parse(i.due + "T12:00:00Z") - Date.parse(today + "T12:00:00Z")) / DAY);
          var rel = n < 0 ? (-n) + (n === -1 ? " day" : " days") + " overdue" : n === 0 ? "today" : n === 1 ? "tomorrow" : "in " + n + " days";
          var ty = TY[i.kind] || [i.kind || "", ""], own = String(i.owner || ""), team = /^(zain|bilal)( · (zain|bilal))?$/i.test(own);
          var who = own ? (team ? own : "Client (" + own + ")") : "—";
          var nm = el("a", "due-c", Lx.full_name || Lx.first_name || ""); nm.href = "#lead-" + Lx.id;
          var ctx = [Lx.work || Lx.topic || "", STAGE[Lx.status] ? STAGE[Lx.status].toLowerCase() : "", ELs[Lx.el_status] || ""].filter(Boolean).join(" · ");
          add(li, add(el("span", "due-w"), el("b", "due-d", new Date(i.due + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })), el("small", late ? "bad" : n <= 3 ? "soon" : "muted", rel)),
            add(el("span"), el("span", "ty " + ty[1], ty[0])),
            add(el("span", "due-cl"), nm),
            add(el("span", "due-x"), el("span", "", i.title), Lx.next_step ? el("small", "muted", "Next step: " + Lx.next_step) : null),
            el("span", team ? "" : "muted", who)); ul2.appendChild(li); }); du2.appendChild(ul2); } }
    // drafts ready to send (for Bilal's leads)
    var dh = $("drafts"); dh.textContent = ""; var D = (d.drafts || []).filter(function (x) { return x.status === "ready" || x.status === "opened"; }), byId = {}; L.forEach(function (l) { byId[l.id] = l; });
    if (!D.length) dh.appendChild(el("p", "muted", "No drafts waiting on your leads."));
    var dg = el("div", "ml-grid dr-rows");
    D.forEach(function (x) {
      var Ld = byId[x.lead_id] || {}, c = el("article", "ml-card dr-row");
      var st = x.status === "sent" ? "Sent by " + (x.sent_by || "?") + " · confirmed " + fmt(ms(x.sent_at)) : x.status === "discarded" ? "Discarded" : x.status === "opened" ? "Opened to send by " + x.opened_by + " · " + fmt(ms(x.opened_at)) + " (not confirmed yet)" : "Ready to send";
      add(c, add(el("div", "dr-info"), add(el("div", "ml-h"), el("b", "", Ld.full_name || Ld.first_name || x.lead_id), el("span", "pill " + (x.status === "sent" ? "g-done" : x.status === "opened" ? "g-waiting" : "g-open"), x.status === "ready" ? "Ready" : x.status)),
        el("div", "ml-s", x.subject), el("div", "muted", "To " + x.to_addr + (x.label ? " · " + x.label : "")), el("div", "muted", st)));
      var pre = el("div", "dr-body", x.body_text); pre.hidden = true;
      var tog = el("button", "btn-s line", "Preview"); tog.type = "button"; tog.addEventListener("click", function () { pre.hidden = !pre.hidden; tog.textContent = pre.hidden ? "Preview" : "Hide"; });
      var act = el("div", "ml-act"); act.appendChild(tog);
      if ((x.status === "ready" || x.status === "opened") && /^[^@\s]+@[^@\s]+$/.test(String(d.partnerEmail || ""))) {
        var me = String(d.partnerEmail).toLowerCase(), cc = String(x.cc_addr || "").split(/[,;\s]+/).filter(function (a) { return a && a.toLowerCase() !== me; });
        if (cc.map(function (a) { return a.toLowerCase(); }).indexOf("zainmerchant@mfa-advisory.com") < 0) cc.push("zainmerchant@mfa-advisory.com");
        var url = "https://mail.google.com/mail/?authuser=" + encodeURIComponent(me) + "&view=cm&fs=1&to=" + encodeURIComponent(x.to_addr) + "&cc=" + encodeURIComponent(cc.join(",")) + "&su=" + encodeURIComponent(x.subject);
        var msg = el("span", "st-msg"), send = el("button", "btn-s gold", "Open in my Gmail to send ↗"); send.title = "Opens a pre-filled email in your Gmail. Nothing is sent until you press Send there."; send.type = "button";
        var copyBody = function () {
          var t = String(x.body_text || "") + "\n\n", h = t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
          try { if (window.ClipboardItem) return navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([t], { type: "text/plain" }), "text/html": new Blob([h], { type: "text/html" }) })]); return navigator.clipboard.writeText(t); } catch (e) { return Promise.reject(e); }
        };
        var go = function (force) {
          var cp = copyBody();
          var wnd = window.open("about:blank", "_blank");
          post("/api/hub/draftopen", { id: x.id, force: !!force }).then(function () { if (wnd) wnd.location = url; Promise.resolve(cp).then(function () { msg.textContent = "Opened in your Gmail with your signature. The email text is copied: click above your signature, paste (Ctrl+V or \u2318V), then Send."; }, function () { msg.textContent = "Opened in your Gmail with your signature. Use Preview to copy the email text above your signature, then Send."; });
            if (!act.querySelector(".cp-again")) { var again = el("button", "btn-s line cp-again", "Copy text again"); again.type = "button"; again.addEventListener("click", function () { copyBody().then(function () { again.textContent = "Copied"; }); }); act.insertBefore(again, msg); } })
            .catch(function (e) { if (wnd) wnd.close(); msg.textContent = e.message; if (/opened this/.test(e.message)) { var f = el("button", "btn-s line", "Send anyway"); f.type = "button"; f.addEventListener("click", function () { go(true); }); act.appendChild(f); } });
        };
        send.addEventListener("click", function () { go(false); });
        add(act, send, msg);
      }
      add(c, act, pre); dg.appendChild(c);
    });
    dh.appendChild(dg);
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
