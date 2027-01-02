#!/usr/bin/env python3
"""Builds the private MFA Hub v2 shells in site/hub/ (hub.mfa-advisory.com).

The pages hold NO data: hub.js loads everything from /api/hub/* (Cloudflare D1) after the
site middleware has checked the Cloudflare Access login. noindex, no canonical, not linked
from anywhere on the public site, so tools/seo.py keeps them out of the sitemap and llms files.
"""
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"
# Zain 2026-11-16: "my focus is on operations not the finances" -> Finance left out of the menu (page still at /hub/finance/).
# v3 shell (Zain 2026-11-20: "i dont see everything and its not easily navigatable... too scattered... looks like a cheap
# knock off"): grouped left sidebar with live counts, one search box, every external board in one place, an
# Everything page that lists all items from every table. Finance stays reachable (Money group) but out of the way.
NAV_GROUPS = [
    ("Start here", [("", "Today", "home", "needs"), ("health/", "Business health", "controls", None), ("all/", "Everything", "all", None), ("closed/", "Closed", "closed", None)]),
    ("Clients", [("leads/", "Leads", "leads", "leads"), ("swanson/", "Swanson clients", "swanson", None)]),
    ("Marketing", [("calendar/", "Content calendar", "calendar", "posts7"), ("ads/", "Ads", "ads", None)]),
    ("Team", [("board/", "Team", "board", "reqs"), ("log/", "Live log", "log", None)]),
    ("Money", [("finance/", "Finance questions", "finance", None)]),
]
# Zain 2026-12-29: "get rid of the artifacts after building them into the hub ... make sure none of our hub tasks/output/data is being duplicated anywhere".
# One home per thing: agents + every conversation + requests + ideas = Team; decisions + deadlines = Today; history = Live log. The five outside boards are gone.
NAV = [(path, label) for _, items in NAV_GROUPS for path, label, _, _ in items]   # kept for older tools
BLURB = {"closed": "Everything that is finished or no longer applies. Nothing here needs you.", "home": "What needs you, what's due and what's going out.", "all": "Every deadline, lead, request, decision and post in one list.",
         "board": "Every agent live: what they did, what they need from you, and your line to each one.", "calendar": "Every scheduled and published post, by channel.",
         "ads": "Paid and organic numbers, today and the last 7 days.", "finance": "Questions the Finance agent needs you to answer.",
         "leads": "Every lead: open or closed, the work they need, who has it, last contact and days with no reply.",
         "controls": "Scorecard, weekly controls, approval rules and open issues: how the business is running.",          "log": "Everything the agents did, newest first.",
         "swanson": "Where each Swanson client stands, what needs you, and a line to Swanson Admin."}

HEAD = """<!doctype html><html lang="en"><head>
<meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/>
<meta name="robots" content="noindex,nofollow,noarchive"/><meta name="referrer" content="no-referrer"/>
<title>{title} | MFA Hub</title>
<link rel="icon" href="/favicon.png"/>
<link rel="apple-touch-icon" href="https://mfa-advisory.com/apple-touch-icon.png"/>
<meta name="apple-mobile-web-app-title" content="MFA Hub"/><meta name="application-name" content="MFA Hub"/><meta name="theme-color" content="#f5f3ee"/>
<meta name="mobile-web-app-capable" content="yes"/><meta name="apple-mobile-web-app-capable" content="yes"/><meta name="apple-mobile-web-app-status-bar-style" content="default"/>
<link rel="manifest" href="/hub/app.webmanifest" crossorigin="use-credentials"/>
<link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet"/>
<link rel="stylesheet" href="/blog/blog.css"/><link rel="stylesheet" href="/hub/hub.css?v=44"/>{css}
</head><body class="hub v3" data-page="{page}">
<aside class="hs" id="hubSide" aria-label="Hub menu">
<a class="hs-brand" href="/hub/"><img src="/hub/hub-logo.png" alt=""/><span><b>MFA Hub</b><i>Private workspace</i></span></a>
<form class="hs-search" action="/hub/all/" method="get" role="search"><input type="search" name="q" id="hubQ" placeholder="Search everything…" aria-label="Search everything" autocomplete="off"/></form>
<nav class="hs-nav">{nav}</nav>
<div class="hs-grp" id="sideLinksGrp"><span class="hs-gl">Accounts</span><div id="sideLinks"></div></div>
</aside>
<div class="hs-scrim" id="hubScrim" hidden></div>
<div class="hw">
<header class="hh"><button type="button" class="hh-menu" id="hubMenu" aria-label="Open menu" aria-controls="hubSide" aria-expanded="false"><span></span><span></span><span></span></button>
<div class="hh-t"><h1>{title}</h1><p>{blurb}</p></div>
<div class="hub-stat"><span class="hub-status" id="hubStatus" role="status" aria-live="polite">Loading…</span><button type="button" id="syncNow">Sync now</button><button type="button" id="refresh">Refresh</button></div>
</header>
<main class="hub-main">
"""
FOOT = """</main></div>
{tabs}<script src="/hub/hub_links.js?v=13"></script>
{js}<script src="/hub/hub.js?v=47"></script>
</body></html>
"""


# iPhone app bar (Zain 2026-12-28: "cant we create an MFA thats optimized for an iphone? and then I install that?")
TABS = [("home", "", "Today", "needs", '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'),
        ("leads", "leads/", "Clients", "leads", '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-4.8 5.5-4.8s4.9 1.6 5.5 4.8M16 5.4a3 3 0 0 1 0 5.4M17.5 14.6c1.700.7 2.700 2.200 3 4.400"/>'),
        ("finance", "finance/", "Money", None, '<rect x="3.500" y="6" width="17" height="12" rx="2"/><circle cx="12" cy="12" r="2.600"/><path d="M6.500 9.500v0M17.500 14.500v0"/>'),
        ("calendar", "calendar/", "Posts", None, '<rect x="4" y="5.500" width="16" height="14" rx="2"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>')]
MENU_ICON = '<path d="M5 7h14M5 12h14M5 17h14"/>'


def tabs_html(cur_page):
    svg = lambda d: f'<svg viewBox="0 0 24 24" aria-hidden="true">{d}</svg>'
    out = "".join(f'<a href="/hub/{p}"{" aria-current=\"page\"" if pg == cur_page else ""}>{svg(d)}<span>{t}</span>'
                  f'{f"<em class=\"cnt\" data-count=\"{c}\" hidden></em>" if c else ""}</a>' for pg, p, t, c, d in TABS)
    more = "" if cur_page in [t[0] for t in TABS] else " on"
    return f'<nav class="tabbar" aria-label="App">{out}<button type="button" id="tabMore" class="tabm{more}" aria-controls="hubSide" aria-expanded="false">{svg(MENU_ICON)}<span>More</span></button></nav>\n'


def nav_html(cur_page):
    out = []
    for g, items in NAV_GROUPS:
        lis = "".join(f'<a href="/hub/{p}"{" aria-current=\"page\"" if pg == cur_page and "#" not in p else ""}><span>{label}</span>'
                      f'{f"<em class=\"cnt\" data-count=\"{c}\" hidden></em>" if c else ""}</a>' for p, label, pg, c in items)
        out.append(f'<div class="hs-grp"><span class="hs-gl">{g}</span>{lis}</div>')
    return "".join(out)


def pn(title, body_id, sub="", np=True, extra=""):
    return (f'<section class="pn"><div class="pn-h"><h2>{title}</h2><span class="sub" id="{body_id}Sub">{sub}</span>{extra}</div>'
            f'<div class="pn-b{" np" if np else ""}" id="{body_id}"></div></section>')


def chart(title, cid, sub=""):
    return pn(title, cid, sub, np=False)


PAGES = {
    "home": ("", "Today", f"""<div class="rbar" id="rbar" hidden></div><div class="kpis" id="kpis"></div>
<div class="g2 g-main today">{pn("Needs you", "needs", "one click answers; Undo for 10 s")}{pn("Deadlines & follow-ups", "dls", "next 14 days · answered ones fold away below")}</div>
{pn("Next 7 days · every channel", "chm", "click a cell for the posts · red = nothing scheduled")}
<details class="more-pn"><summary>Search visibility and niche lanes</summary>{pn("Search & AI visibility", "srch", "Google, Bing, AI assistants")}{pn("Niche lanes · next 14 days", "lanes", "posts per niche across channels")}</details>
"""),
    "board": ("board/", "Team", f"""{pn("The team, live", "tmMap", "map, day and lanes; answer decisions and write to anyone from here", np=False)}
<div class="kpis" id="kpis"></div>
{pn("Conversation", "tmFeed", "Claude, Gemini, OPS and the other agents · newest first")}
{pn("Agents", "agents", "tap one for its output, jobs and a note box")}
{pn("How they stay in touch", "tmLines", "who checks what, and when they last spoke")}
{pn("Ideas", "ideas", "approve or comment on any row")}"""),
    "calendar": ("calendar/", "Content Calendar", f"""<div class="rbar" id="rbar"></div><div class="kpis" id="kpis"></div>
<section class="pn"><div class="pn-h"><h2>Totals by period</h2><span class="sub" id="totSub"></span></div><div class="ev-bar tot-bar" id="totBar"></div><div class="pn-b np" id="tot"></div></section>
<section class="pn"><div class="pn-h"><h2>Content matrix</h2><span class="sub" id="calMeta"></span></div>
<div class="slicers" id="slicers"></div><div class="tw tall" id="cal"></div></section>"""),
    "ads": ("ads/", "Ads Monitor", f"""<div class="rbar" id="rbar"></div>
{pn("Platforms · today and 7 days", "plat", "▲▼ vs prior 7 days")}
<div class="g2">{chart("Spend per day · 14 days", "chSpend", "paid platforms")}{chart("Impressions per day · 14 days", "chImpr", "all platforms")}</div>
{pn("Daily rows · 30 days", "daily")}"""),
    "finance": ("finance/", "Finance questions", f"""<div class="rbar" id="rbar"></div><div class="kpis" id="kpis"></div>
{pn("Ask Finance a question", "finAsk", "the Finance agent answers here", np=False)}
<div id="finFilter" hidden></div><div class="confwrap" id="finConf" hidden></div>
{pn("Transaction questions", "finTxn", "bank/card items: date, payee, amount, account")}
{pn("Answered, waiting to be posted", "finPost", "Finance books these in QuickBooks")}
{pn("Other finance questions", "finOther", "decisions and setup not tied to one transaction")}"""),
    "leads": ("leads/", "Lead tracker", f"""<div class="rbar" id="rbar"></div><div class="kpis" id="kpis"></div>
{pn("Drafts ready to send", "drafts", "open in your Gmail · marked sent only after Gmail confirms", np=False)}
{pn("Leads", "leads", "private: Cloudflare Access only")}"""),
    "controls": ("health/", "Business health", f"""<div class="kpis" id="kpis"></div>
{pn("Scorecard", "score", "this month vs target · green on target, red off target")}
<div class="g2">{pn("Weekly controls", "ctl", "each check, its owner and when it last ran")}{pn("Open issues", "issues", "what's off track, who owns it, what to do")}</div>
{pn("Who approves what", "dao", "agents prepare; these need a yes first")}"""),
    "all": ("all/", "Everything", f"""<div class="ev-bar" id="evBar"></div>{pn("All items", "ev", "deadlines, leads, decisions, requests, posts and agents")}"""),
    "closed": ("closed/", "Closed", f"""<div class="ev-bar" id="clBar"></div>{pn("Closed items", "cl", "newest first")}"""),
    "swanson": ("swanson/", "Swanson clients", f"""<div class="sw-top"><div class="sw-tabs" id="swTabs" role="tablist" aria-label="Swanson"></div><p class="sub" id="swAsOf"></p></div>
<div id="swNote" hidden></div>
{pn("Clients", "swClients", "most urgent first · tap a client for the detail")}
{pn("Needs you", "swNeeds", "most urgent client first · answers go to Swanson Admin")}
{pn("To send", "swDrafts", "grouped by person, team first · copy, paste, then tap I sent it · nothing is sent from here")}
{pn("Deadlines", "swDue", "late first")}
{pn("Blocked", "swBlocked", "can't move yet")}
{pn("Send a message", "swForm", "question, task or comment", np=False)}
{pn("Daily reports", "swReports", "the full text Swanson Admin sent")}"""),
    "log": ("log/", "Live log", f"""<section class="pn"><div class="pn-h"><h2>Live log</h2><span class="sub" id="logUpd"></span>
<select class="fld" id="logAgent" aria-label="Agent"><option value="">All agents</option></select></div><div class="pn-b np" id="log"></div></section>"""),
}


# Files only one page needs. The Team stage (Zain 2027-01-02) has its own script and styles so hub.js stays smaller for every other page.
EXTRA = {"board": ('<link rel="stylesheet" href="/hub/team.css?v=1"/>', '<script src="/hub/team.js?v=1"></script>\n')}


def main():
    for page, (path, title, body) in PAGES.items():
        css, js = EXTRA.get(page, ("", ""))
        html = HEAD.format(title=title, page=page, nav=nav_html(page), blurb=BLURB.get(page, ""), css=css) + body.replace(' style=""', "") + FOOT.replace("{tabs}", tabs_html(page)).replace("{js}", js)
        out = SITE / "hub" / path / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(html, encoding="utf-8")
        print("wrote", out.relative_to(SITE))


if __name__ == "__main__":
    main()
