#!/usr/bin/env python3
"""Build the MFA Insights blog (static) from content/posts/*.html.

Each post source file starts with a JSON metadata block inside an HTML comment:

    <!--meta
    { "title": "...", "slug": "...", "date": "2026-10-09", ... }
    -->
    <p>Article body HTML ...</p>

Outputs (all under site/):
    blog/index.html            listing page
    blog/<slug>/index.html     article pages (CTA, sources, disclaimer added automatically)
    blog/feed.xml              RSS 2.0 feed (used later for the weekly newsletter)
    sitemap.xml, robots.txt

Run from the repo root:  python3 tools/build_blog.py
Standard library only, so it runs anywhere (Netlify needs no build step; output is committed).
"""
import html, json, re, sys
from datetime import datetime, timezone
from email.utils import format_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
import hashlib
CSS_VER = hashlib.sha1((SITE / "blog" / "blog.css").read_bytes()).hexdigest()[:10]  # cache-buster: new CSS = new URL
sys.path.insert(0, str(Path(__file__).resolve().parent))
import ui_kit  # noqa: E402  shared FAQ accordion + animations (also used by build_landing.py)
import seo  # noqa: E402  JSON-LD building blocks, sitemap/robots/llms/catalog (tools/seo.py)
UI_VER = hashlib.sha1(ui_kit.UI_CSS.encode()).hexdigest()[:10]
(SITE / "blog" / "ui.css").write_text(ui_kit.UI_CSS.strip() + "\n", encoding="utf-8")
POSTS_DIR = ROOT / "content" / "posts"
PAGES_DIR = ROOT / "content" / "pages"
BASE = "https://mfa-advisory.com"
BOOK_URL = BASE + "/book/"
FORM_ENDPOINT = "https://formsubmit.co/ajax/info@mfa-advisory.com"   # same inbox as the site contact forms
EMAIL = "info@mfa-advisory.com"
PHONE = "(347) 205-4468"
TEL = "+13472054468"
# Google booking calendar (same as tools/build_landing.py BOOK_URL)
BOOK_CAL = "https://calendar.google.com/calendar/appointments/schedules/AcZssZ2z1XCM1FcZDRE6VnHyWPfqXcgkL1-kxgrTJaKaM-0VCun9u0cVIziW87B0XAQGVXE51SZ0LOo9"
# Google Ads tag + conversions on every page: one shared helper, see tools/ads.py (writes site/assets/ads.js).
import ads  # noqa: E402
ADS = ads.ADS
GTAG = ads.TAG
ads.write_assets()
# Newsletter signups go straight into MailerLite (account 2707043, embedded form "MFA Insights – website signup",
# group "MFA Insights Newsletter", double opt-in ON). Unsubscribes from emails are handled by MailerLite's own
# {$unsubscribe} link; the site's /newsletter/unsubscribe/ page is a backup that emails info@ via FormSubmit.
NEWSLETTER_ENDPOINT = "https://assets.mailerlite.com/jsonp/2707043/forms/201153544226604130/subscribe"
UNSUB_ENDPOINT = FORM_ENDPOINT
NEWSLETTER_NAME = "MFA Insights"
GUMROAD_JS = '<script src="https://gumroad.com/js/gumroad.js"></script>'   # overlay checkout for the products box (same as /shop/)
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"/>'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>'
         '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400'
         '&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>')
MAIL_ICON = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" '
             'stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/>'
             '<path d="m22 7-10 6L2 7"/></svg>')
TOPICS = ["IRS & Federal Tax", "New Jersey Tax", "New York Tax", "Tax Filing & Deadlines", "Tax Planning", "Accrual Accounting", "QuickBooks Tips & Updates",
          "Bookkeeping Best Practices", "Small & Mid-Sized Business Finance"]
INDEX_DESC = ("Plain-English tax, accounting and QuickBooks guides: IRS, New Jersey and New York deadlines, "
              "tax planning, bookkeeping and accrual accounting.")
BLOG_DESC = ("Practical tax, accounting, and QuickBooks guidance for individuals and small and mid-sized businesses: "
             "IRS, New Jersey and New York filing deadlines and tax updates, tax planning, accrual accounting, bookkeeping best practices, and QuickBooks tips.")
BLOG_NODE = {"@type": "Blog", "@id": BASE + "/blog/#blog", "name": "MFA Insights", "url": BASE + "/blog/",
             "description": BLOG_DESC, "inLanguage": "en-US", "publisher": {"@id": seo.ORG_ID}}
# Default author for every post (override per post with "author" in the meta).
AUTHOR_LINKEDIN = "https://www.linkedin.com/in/zainmerchant50"
AUTHOR_PATH = "/authors/zain-merchant/"
AUTHOR = {
    "name": "Zain Merchant",
    "credential": "ACCA",
    "title": "Founder & Principal, Merchant Financial Advisory",
    "url": BASE + AUTHOR_PATH,
    "linkedin": AUTHOR_LINKEDIN,
    "sameAs": [AUTHOR_LINKEDIN, "https://www.upwork.com/freelancers/zainmerchant50", "https://www.fiverr.com/zainmerchant50"],
    "bio": ("Zain Merchant, ACCA, is the founder and principal of Merchant Financial Advisory. A QuickBooks ProAdvisor "
            "with 10 years of accounting, audit and tax experience, including PwC New York and EY, he helps individuals and small and mid-sized businesses with "
            "accrual accounting, clean books, and tax filing and preparation."),
}


def person_ld(a):
    p = {"@type": "Person", "@id": a["url"] + "#person", "name": a["name"], "url": a["url"], "jobTitle": a["title"],
         "honorificSuffix": a["credential"], "sameAs": a["sameAs"],
         "worksFor": {"@id": seo.ORG_ID}}
    if a["credential"] == "ACCA":
        p["memberOf"] = {"@type": "Organization", "name": "ACCA", "url": "https://www.accaglobal.com/"}
    if a.get("bio"):
        p["description"] = a["bio"]   # the same bio is visible in the "About the author" box on every post
    return p


LI_ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.23 0z"/></svg>')


def author_box(a):
    initials = "".join(w[0] for w in a["name"].split()[:2])
    return (f'<aside class="author" aria-label="About the author"><div class="av" aria-hidden="true">{initials}</div>'
            f'<div><span class="author-k">About the author</span>'
            f'<a class="author-n" href="{a["url"]}" rel="author">{esc(a["name"])}, {esc(a["credential"])}</a>'
            f'<span class="author-t">{esc(a["title"])}</span><p>{esc(a["bio"])}</p>'
            f'<a class="author-li" href="{a["linkedin"]}" target="_blank" rel="noopener">{LI_ICON}Connect on LinkedIn</a>'
            f'<a class="author-more" href="{a["url"]}">More articles by {esc(a["name"].split()[0])} →</a></div></aside>')


DISCLAIMER = ("This article is general information, not tax, legal, or financial advice, and reading it does not "
              "create a client relationship. Tax rules change and every situation is different; confirm the details "
              "for your situation with a qualified professional before acting.")

esc = lambda s: html.escape(str(s), quote=True)

# Search-engine title tag and meta description per post (tools/seo_overrides.json) where the post's own are too long.
SEO_OVR = json.loads((Path(__file__).resolve().parent / "seo_overrides.json").read_text(encoding="utf-8"))


def post_tags(p):
    o = SEO_OVR.get(p["slug"], {})
    return o.get("title") or p.get("seoTitle", p["title"]) + " | MFA Insights", o.get("desc") or p["description"]


def load_posts():
    posts = []
    for f in sorted(POSTS_DIR.glob("*.html")):
        raw = f.read_text(encoding="utf-8")
        m = re.match(r"\s*<!--meta\s*(\{.*?\})\s*-->\s*(.*)\Z", raw, re.S)
        if not m:
            sys.exit(f"{f.name}: missing <!--meta {{...}} --> header")
        meta, body = json.loads(m.group(1)), m.group(2).strip()
        for k in ("title", "slug", "date", "description", "dek", "category", "cover", "coverAlt", "og", "sources"):
            if k not in meta:
                sys.exit(f"{f.name}: meta missing '{k}'")
        if meta.get("status", "published") != "published":
            continue
        words = len(re.sub(r"<[^>]+>", " ", body).split())
        meta["minutes"] = max(1, round(words / 225))
        meta["body"] = body
        meta["dt"] = datetime.fromisoformat(meta["date"]).replace(tzinfo=timezone.utc)
        posts.append(meta)
    posts.sort(key=lambda p: (p["dt"], p.get("time", "00:00")), reverse=True)  # optional "time" (HH:MM) breaks same-day ties
    return posts


def nav(active):
    """Site header: brand, links with dropdown menus (ui_kit.NAV, one source for the whole site), Contact Us and,
    on phones, a menu button that opens the same groups as expandable rows (ui_kit.mobile_sheet)."""
    return f'''<header class="bnav"><div class="wrap bnav-in">
  <a href="/" class="brand" aria-label="Merchant Financial Advisory — home"><img src="/logo-hex.png?v=2" alt="" width="58" height="58" style="border-radius:0;box-shadow:none;object-fit:contain"/><span class="brand-txt"><b>Merchant</b><i>Financial Advisory</i></span></a>
  <nav class="bnav-links" aria-label="Main navigation">{ui_kit.nav_links(active)}<a href="/#contact" class="cta">{MAIL_ICON}<span>Contact Us</span></a>{ui_kit.BURGER_BTN}</nav>
</div></header>{ui_kit.mobile_sheet(active)}'''


SOCIAL_ROW = ('<nav class="socs" aria-label="MFA on social media" style="flex-basis:100%;display:flex;flex-wrap:wrap;gap:6px 18px">'
              '<span>Follow MFA:</span>' + "".join(
                  f'<a href="{u}" target="_blank" rel="noopener noreferrer">{n}</a>' for n, u in seo.SOCIAL) + '</nav>')

FOOT = f'''<footer class="bfoot"><div class="wrap">
  <span>© {datetime.now().year} Merchant Financial Advisory LLC · Princeton, NJ · <a href="tel:+13472054468" data-conv="call">(347) 205-4468</a> · Serving New Jersey, New York and clients nationwide</span>
  <nav><a href="/">Home</a><a href="/#reviews">Reviews</a><a href="/resources/">Resources</a><a href="/shop/">Shop</a><a href="/blog/">Insights</a><a href="/newsletter/">Newsletter</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/disclaimer">Disclaimer</a><a href="/blog/feed.xml">RSS</a><a href="/site-map/">Site map</a><a href="mailto:{EMAIL}">{EMAIL}</a></nav>
  {SOCIAL_ROW}
  <p class="legal">Content on this site is general information only and is not tax, accounting, legal, or financial advice. Reading it or contacting us does not create a client relationship. See our <a href="/disclaimer">Disclaimer</a>.</p>
</div></footer>''' + ui_kit.UI_JS


def head(title, desc, url, image, extra="", keywords=None, og_type="website"):
    kw = f'<meta name="keywords" content="{esc(", ".join(keywords))}"/>' if keywords else ""
    # Pages that pass their own robots tag (noindex) keep it; every other page gets the default that allows large previews.
    robots = "" if 'name="robots"' in extra else '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"/>'
    return f'''<!doctype html><html lang="en"><head>
<meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}"/>{kw}{robots}
<link rel="canonical" href="{url}"/>
<meta property="og:type" content="{og_type}"/><meta property="og:site_name" content="Merchant Financial Advisory"/><meta property="og:locale" content="en_US"/>
<meta property="og:title" content="{esc(title)}"/><meta property="og:description" content="{esc(desc)}"/>
<meta property="og:url" content="{url}"/><meta property="og:image" content="{image}"/>
<meta name="twitter:card" content="summary_large_image"/><meta name="twitter:title" content="{esc(title)}"/><meta name="twitter:description" content="{esc(desc)}"/><meta name="twitter:image" content="{image}"/>
<link rel="icon" href="/favicon.png"/><link rel="apple-touch-icon" href="/apple-touch-icon.png"/>
<link rel="alternate" type="application/rss+xml" title="MFA Insights" href="/blog/feed.xml"/>
{GTAG}
{FONTS}<link rel="stylesheet" href="/blog/blog.css?v={CSS_VER}"/><link rel="stylesheet" href="/blog/ui.css?v={UI_VER}"/>
{extra}</head>'''


def help_box(p, where="top"):
    """'Need help with this form? Book a call' box for tax-form guides (meta "formHelp": "Form 1065")."""
    form = p.get("formHelp")
    if not form:
        return ""
    lead = (f"Filing {esc(form)} yourself and want someone to check it, or to handle it for you?" if where == "top"
            else f"If {esc(form)} still feels like a lot, we can prepare it with you or for you.")
    return f'''<aside class="helpbox helpbox-{where}" aria-label="Book a call about {esc(form)}">
  <p class="hb-h">Need help with this form? Book a call</p>
  <p class="hb-p">{lead} {"Book a 30-minute call or call us at" if where == "top" else "Pick a 30-minute slot, or phone us at"} {PHONE}.</p>
  <div class="hb-btns"><a class="btn btn-gold" href="{BOOK_CAL}" target="_blank" rel="noopener" data-conv="book">Book a call</a><a class="btn btn-line" href="tel:{TEL}" data-conv="call">Call {PHONE}</a></div>
</aside>'''


def post_products(p):
    """Live shop products for a post's meta "products": ["19", "17"] (catalog ids). Drafts/missing ids are skipped."""
    ids = p.get("products") or []
    if not ids:
        return []
    cat = json.loads((ROOT / "catalog" / "products.json").read_text(encoding="utf-8"))
    slug_by_id = {c["id"]: c["slug"] for c in cat["products"]}
    live = {x["slug"]: x for x in seo.live_products()}   # status "live" with a Gumroad URL
    out = []
    for i in ids:
        x = live.get(slug_by_id.get(str(i)))
        if x and x not in out:
            out.append(x)
    return out


def buy_btn(x, cls):
    """Etsy listings open in a new tab; Gumroad links open the overlay checkout on the page."""
    if x.get("via") == "etsy":
        return f'<a class="{cls}" href="{esc(x["url"])}" target="_blank" rel="noopener" data-shop="{esc(x["slug"])}">Buy on Etsy</a>'
    return f'<a class="{cls}" href="{esc(x["url"])}" data-shop="{esc(x["slug"])}">Buy now</a>'


# Post slug -> audience pages linked in a "Related on MFA" strip above the footer (Site session, 2026-10-25: internal links
# to /artists/ and /international-students/ from the guides that answer the same questions). Same component as tool pages.
_ART, _INTL = ("/artists/", "Taxes for artists & creatives"), ("/international-students/", "International student tax filing")
AUDIENCE_LINKS = {
    "schedule-c-guide-single-member-llc": [_ART], "section-179-bonus-depreciation-2026": [_ART],
    "nj-sales-tax-st50-filing-guide": [_ART], "form-1099-preparation-guide-2026": [_ART],
    "which-tax-form-llc-corporation": [_ART], "year-end-tax-planning-2026-key-dates": [_ART, _INTL],
    "2027-tax-calendar": [_INTL, _ART], "october-15-2026-tax-extension-deadline": [_INTL],
}


def audience_strip(p):
    links = AUDIENCE_LINKS.get(p["slug"], [])
    if not links:
        return ""
    li = "".join(f'<a href="{u}">{esc(t)}</a>' for u, t in links)
    return f'<nav class="relnav" aria-label="Related on MFA"><div class="wrap"><span>Related on MFA</span>{li}</div></nav>'


def products_box(p):
    """'Do it yourself with our tools' cards (catalog name, price, blurb, format, Gumroad overlay Buy now)."""
    items = post_products(p)
    if not items:
        return ""
    cards = "".join(f'''<li class="pb-card">
    <span class="pb-fmt">{esc(x["format"])}</span>
    <p class="pb-n">{esc(x["name"])}</p>
    <p class="pb-b">{esc(x["blurb"])}</p>
    <div class="pb-foot"><span class="pb-price">${esc(x["price"])}</span>{buy_btn(x, "btn btn-gold pb-buy")}</div>
  </li>''' for x in items)
    return f'''<aside class="prodbox" aria-label="Tools for doing this yourself">
  <p class="pb-h">Do it yourself with our tools</p>
  <ul class="pb-list">{cards}</ul>
  <p class="pb-b">Bought a tool and want us to take it from there? Book paid work within 30 days and we credit what you paid.</p>
  <a class="pb-all" href="/shop/">See all tools in the shop &rarr;</a>
</aside>
'''


# Blog post -> the MFA service page it should send readers to (internal linking for search and AI answers, 2026-11-06).
# A post can override with a "service" meta field (a site path). Category is the fallback. Skipped when the body already links it.
SERVICE_LABELS = {
    "/1099-filing/": "1099 filing service (1099-NEC and 1099-MISC)", "/late-tax-return/": "Late tax return filing",
    "/quarterly-estimated-taxes/": "Quarterly estimated tax service", "/s-corp-election/": "S corp election (Form 2553)",
    "/year-end-tax-planning/": "Year-end tax planning session", "/llc-formation/": "LLC formation in all 50 states",
    "/services/#tax-preparation": "Tax preparation and filing", "/services/#tax-planning": "Tax planning and strategy",
    "/services/#bookkeeping": "Bookkeeping and accounting", "/princeton-nj/": "Bookkeeping and tax preparation in Princeton, NJ",
    # Niche service pages (Dec 15: internal-link map, so buying-intent pages get links from matching posts)
    "/rideshare-driver-taxes/": "Rideshare and delivery driver taxes", "/travel-nurse-taxes/": "Travel nurse taxes",
    "/truck-driver-taxes/": "Owner-operator truck driver taxes", "/content-creator-taxes/": "Content creator taxes",
    "/trades-taxes/": "Taxes for contractors and trades", "/saas-founder-books/": "Bookkeeping for SaaS founders",
    "/online-seller-bookkeeping/": "Bookkeeping for online sellers", "/accounting-firm-support/": "Support for accounting firms", "/booth-renters/": "Taxes for salon booth renters",
    "/foreign-owned-llc/": "Foreign-owned LLC filings (Form 5472)", "/rental-property-taxes/": "Rental property taxes",
}
SERVICE_FOR = {
    "stripe-payouts-vs-revenue-saas-bookkeeping-2026": "/saas-founder-books/",
    "etsy-shopify-seller-taxes-1099-k-vs-revenue-2026": "/online-seller-bookkeeping/",
    "1099-income-filing-threshold": "/quarterly-estimated-taxes/", "2027-tax-calendar": "/quarterly-estimated-taxes/",
    "adoption-tax-credit-refund-2026": "/services/#tax-preparation", "ai-in-accounting-and-tax-2026": "/services/#bookkeeping",
    "federal-scholarship-tax-credit-2027": "/services/#tax-planning", "filing-taxes-late-2025-return": "/late-tax-return/",
    "form-1065-guide-llc": "/services/#tax-preparation", "form-1099-preparation-guide-2026": "/1099-filing/",
    "form-1120s-s-corp-guide": "/s-corp-election/", "hiring-overseas-contractors-taxes-w8ben": "/1099-filing/",
    "llc-taxed-as-s-corp-guide": "/s-corp-election/", "nj-property-tax-relief-anchor-stay-nj-2026": "/princeton-nj/",
    "nj-sales-tax-st50-filing-guide": "/services/#bookkeeping", "october-15-2026-tax-extension-deadline": "/late-tax-return/",
    "salt-cap-2026-nj-ny-pte-tax": "/services/#tax-planning", "schedule-c-guide-single-member-llc": "/services/#tax-preparation",
    "section-179-bonus-depreciation-2026": "/year-end-tax-planning/", "small-business-tax-write-offs-2026": "/year-end-tax-planning/",
    "social-security-wage-base-2027-self-employed": "/s-corp-election/", "which-tax-form-llc-corporation": "/llc-formation/",
    "year-end-tax-planning-2026-key-dates": "/year-end-tax-planning/", "internet-deduction-business-use": "/year-end-tax-planning/",
    "month-end-close-checklist-small-business": "/services/#bookkeeping",
    "business-tax-return-deadline-late": "/late-tax-return/",
    "rental-property-repairs-vs-improvements-2026": "/services/#tax-preparation",
    "is-it-safe-to-use-ai-for-taxes-2026": "/services/#tax-preparation",
    "uber-lyft-doordash-taxes-mileage-vs-actual-expenses-2026": "/rideshare-driver-taxes/",
    "travel-nurse-taxes-tax-home-stipends-2026": "/travel-nurse-taxes/",
    "owner-operator-truck-driver-taxes-per-diem-form-2290-2026": "/truck-driver-taxes/",
    "influencer-taxes-brand-deals-gifted-products-1099-k-2026": "/content-creator-taxes/",
    "gta-vi-streamer-taxes-2026": "/content-creator-taxes/",
    "do-contractors-report-cash-zelle-payments-taxes-2026": "/trades-taxes/",
    "what-can-contractors-write-off-tax-deductions-trades-2026": "/trades-taxes/",
    "booth-rent-tax-deductions-salon-booth-renters-2026": "/booth-renters/",
    "no-tax-on-tips-barbers-stylists-nail-techs-2026": "/booth-renters/",
    "foreign-owned-llc-form-5472-25000-penalty-2026": "/foreign-owned-llc/",
    "rental-loss-offset-w2-income-25000-allowance-2026": "/rental-property-taxes/",
}
SERVICE_BY_CATEGORY = {"Tax Planning": "/services/#tax-planning", "Tax Deadlines": "/services/#tax-preparation",
                       "Bookkeeping": "/services/#bookkeeping"}


def service_link(p):
    u = p.get("service") or SERVICE_FOR.get(p["slug"]) or SERVICE_BY_CATEGORY.get(p["category"])
    if not u or u not in SERVICE_LABELS or f'href="{u}"' in p["body"]:
        return ""
    return (f'<p class="svc-rel"><strong>Related MFA service:</strong> <a href="{u}">{esc(SERVICE_LABELS[u])}</a>. '
            f'Questions first? <a href="/book/">Book a consultation</a>.</p>\n')


def related_box(p):
    """'Related products in our shop' for posts with no catalog "products" meta (mapping: tool_products.BLOG_MAP). UTM-tagged Etsy buy."""
    import tool_products
    items = tool_products.blog_items(p["slug"])
    if not items or post_products(p):
        return ""
    cards = "".join(f'''<li class="pb-card">
    <span class="pb-fmt">{esc(x["format"])}</span>
    <p class="pb-n">{esc(x["name"])}</p>
    <p class="pb-b">{esc(x["blurb"])}</p>
    <div class="pb-foot"><span class="pb-price">${esc(x["price"])}</span><span class="pb-btns">{tool_products.blog_buy(x, p["slug"], "blog").replace('class="btn btn-gold"', 'class="btn btn-gold pb-buy"')}<a class="pb-shop" href="/shop/">View in shop</a></span></div>
  </li>''' for x in items)
    return f'''<aside class="prodbox" id="shop-products" aria-label="Related products in our shop">
  <p class="pb-h">Related products in our shop</p>
  <ul class="pb-list">{cards}</ul>
</aside>
'''


def with_help(p, body):
    """Insert the top help box right after the Executive summary box."""
    box = help_box(p, "top")
    if not box:
        return body
    i = body.find('<p class="bottom-line">')
    j = body.find("</div>", i) if i >= 0 else -1
    if j < 0:
        return box + body
    return body[:j + 6] + "\n" + box + body[j + 6:]


def cta(p):
    topic = p.get("ctaTopic", "your situation")
    return f'''<section class="cta-block" aria-label="Book a consultation"><div class="cta-card">
  <span class="eyebrow">Talk to MFA</span>
  <h2>{esc(p.get("ctaHeadline", "Want a second set of eyes before you act?"))}</h2>
  <p>Book a 30-minute consultation to talk through {esc(topic)}, or email us at <a href="mailto:{EMAIL}" style="color:#D8B769;border-bottom:1px solid rgba(216,183,105,.5)">{EMAIL}</a>. We provide accounting, tax and business solutions for individuals and small and mid-sized businesses in New Jersey, New York and nationwide.</p>
  <div class="cta-btns"><a class="btn btn-gold" href="{BOOK_URL}" data-conv="book">Book a consultation</a><a class="btn btn-line" href="mailto:{EMAIL}?subject={esc(p['title'])}">Email info@mfa-advisory.com</a></div>
</div></section>'''


def ask_box(p):
    """Private 'Have a question about this?' form on every post. Sent by FormSubmit to EMAIL (not published)."""
    return f'''<section class="ask" aria-label="Ask a question about this article">
  <h2>Have a question about this?</h2>
  <p>Ask us privately. Your question goes straight to our inbox, not onto the page, and we reply by email. Please don't include Social Security or account numbers.</p>
  <form class="ask-f" data-post="{esc(p["title"])}" novalidate>
    <div class="ask-row"><label>Name<input name="name" autocomplete="name" required/></label><label>Email<input name="email" type="email" autocomplete="email" required/></label></div>
    <label>Your question<textarea name="question" rows="4" required placeholder="Type your question about this article"></textarea></label>
    <input class="ask-hp" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true"/>
    <button class="btn btn-ink" type="submit">Send my question</button>
    <p class="ask-st" role="status" aria-live="polite"></p>
  </form>
  <p class="ask-done" hidden>Thanks, your question is in. We'll reply by email.</p>
</section>
<script>
(function(){{var s=document.currentScript.previousElementSibling,f=s.querySelector('.ask-f'),st=s.querySelector('.ask-st');
f.addEventListener('submit',function(e){{e.preventDefault();if(f._honey.value)return;if(!f.checkValidity()){{f.reportValidity();return;}}
var b=f.querySelector('button'),l=b.textContent;b.disabled=true;b.textContent='Sending\u2026';var d=new FormData(f);
d.append('article',f.dataset.post);d.append('page',location.href);d.append('_subject','Blog question: '+f.dataset.post);d.append('_captcha','false');d.append('_template','table');
fetch('{FORM_ENDPOINT}',{{method:'POST',headers:{{'Accept':'application/json'}},body:d}}).then(function(r){{if(!r.ok)throw 0;return r.json();}})
.then(function(j){{if(j.success===false||j.success==='false')throw 0;f.hidden=true;s.querySelector('.ask-done').hidden=false;if(window.mfaLead)mfaLead('blog_question');}})
.catch(function(){{st.textContent='Couldn’t send. Please email {EMAIL} directly.';b.disabled=false;b.textContent=l;}});}});}})();
</script>'''


SHARE_ICONS = {
    "linkedin": '<path fill="currentColor" d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.23 0z"/>',
    "x": '<path fill="currentColor" d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z"/>',
    "facebook": '<path fill="currentColor" d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07"/>',
    "email": '<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></g>',
    "link": '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></g>',
    "share": '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4M12 2v13"/></g>',
}


def share_bar(p, url, variant=""):
    from urllib.parse import quote
    u, t = quote(url, safe=""), quote(p["title"], safe="")
    ic = lambda k: f'<svg viewBox="0 0 24 24" aria-hidden="true">{SHARE_ICONS[k]}</svg>'
    links = [
        ("linkedin", "Share on LinkedIn", f"https://www.linkedin.com/sharing/share-offsite/?url={u}"),
        ("x", "Share on X", f"https://twitter.com/intent/tweet?url={u}&text={t}"),
        ("facebook", "Share on Facebook", f"https://www.facebook.com/sharer/sharer.php?u={u}"),
        ("email", "Share by email", f"mailto:?subject={t}&body={quote(p['description'] + ' ', safe='')}{u}"),
    ]
    a = "".join(f'<a class="sh sh-{k}" href="{h}" target="_blank" rel="noopener" aria-label="{lbl}" title="{lbl}">{ic(k)}</a>'
                for k, lbl, h in links)
    return (f'<div class="share {variant}" data-url="{esc(url)}" data-title="{esc(p["title"])}">'
            f'<span class="share-lbl">Share</span>'
            f'<a class="sh sh-li-wide" href="{links[0][2]}" target="_blank" rel="noopener">{ic("linkedin")}<span>Post on LinkedIn</span></a>'
            f'{a}<button type="button" class="sh sh-copy" aria-label="Copy link">{ic("link")}<span>Copy link</span></button>'
            f'<button type="button" class="sh sh-native" aria-label="Share" hidden>{ic("share")}</button></div>')


SHARE_JS = """<script>
(function(){document.querySelectorAll('.share').forEach(function(b){
 var url=b.getAttribute('data-url'),title=b.getAttribute('data-title');
 var c=b.querySelector('.sh-copy'),lbl=c.querySelector('span');
 c.addEventListener('click',function(){
  var done=function(){lbl.textContent='Link copied';c.classList.add('ok');setTimeout(function(){lbl.textContent='Copy link';c.classList.remove('ok')},2200)};
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(url).then(done,fallback)}else{fallback()}
  function fallback(){var t=document.createElement('textarea');t.value=url;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();try{document.execCommand('copy');done()}catch(e){prompt('Copy this link:',url)}document.body.removeChild(t)}
 });
 var n=b.querySelector('.sh-native');
 if(navigator.share&&matchMedia('(pointer:coarse)').matches){n.hidden=false;n.addEventListener('click',function(){navigator.share({title:title,url:url}).catch(function(){})})}
});})();
</script>"""


def faq_schema(body):
    pairs = ui_kit.faq_pairs(body)
    strip = lambda h: html.unescape(re.sub(r"<[^>]+>", "", h)).strip()
    if not pairs:
        return None
    return {"@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": strip(q), "acceptedAnswer": {"@type": "Answer", "text": strip(a)}} for q, a in pairs]}



def seo_lint(p):
    """Warn when target keywords aren't actually used on the page (meta keywords alone don't rank)."""
    norm = lambda t: re.sub(r"[^a-z0-9$%]+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t)).lower()).strip()
    body, title = norm(p["body"]), norm(p.get("seoTitle", "") + " " + p["title"])
    heads = norm(" ".join(re.findall(r"<h[23]>(.*?)</h[23]>", p["body"])))
    intro = " ".join(body.split()[:160])
    warn = []
    kws = p.get("keywords", [])
    if kws:
        prim = norm(kws[0]).split()
        if not all(w in title.split() for w in prim):
            warn.append(f"primary keyword '{kws[0]}' not fully in title/seoTitle")
        if norm(kws[0]) not in intro and norm(kws[0]) not in heads:
            warn.append(f"primary keyword '{kws[0]}' not in first 160 words or a heading")
    for k in kws:
        if norm(k) not in body and norm(k) not in title:
            warn.append(f"keyword '{k}' never appears in the article text")
    ttl, mdesc = post_tags(p)
    if len(ttl) > 60:
        warn.append(f"title tag is {len(ttl)} chars (max 60): add a shorter one to tools/seo_overrides.json")
    if not 110 <= len(mdesc) <= 155:
        warn.append(f"meta description is {len(mdesc)} chars (aim 120-155): add one to tools/seo_overrides.json")
    for w in warn:
        print(f"  SEO [{p['slug']}]: {w}")
    return warn


_TAG_UP = {"nj": "NJ", "ny": "NY", "nyc": "NYC", "llc": "LLC", "llcs": "LLCs", "irs": "IRS", "st-50": "ST-50", "salt": "SALT",
           "ptet": "PTET", "bait": "BAIT", "ira": "IRA", "hsa": "HSA", "sep-ira": "SEP-IRA", "ai": "AI", "k-1": "K-1", "k-1s": "K-1s"}
_TAG_CAP = {"schedule", "section", "new", "jersey", "york", "quickbooks"}


def tag_label(k):
    """Display casing for keyword tags (the keyword data stays lowercase for SEO tooling)."""
    words = k.split(" ")
    out = []
    for i, w in enumerate(words):
        lw = w.lower()
        prev = words[i - 1].lower() if i else ""
        if lw in _TAG_UP:
            w = _TAG_UP[lw]
        elif lw in _TAG_CAP and w == lw:
            w = lw.capitalize()
        elif lw == "form" and i + 1 < len(words) and words[i + 1][:1].isdigit():
            w = "Form"
        elif lw.endswith("-s") and lw[:-2].isdigit():
            w = w[:-1] + "S"
        elif lw in ("s", "c") and i + 1 < len(words) and words[i + 1].lower() in ("corp", "corporation", "corps"):
            w = lw.upper()
        elif lw in ("c", "e", "se") and prev == "schedule":
            w = lw.upper()
        out.append(w)
    t = " ".join(out)
    return t[:1].upper() + t[1:]


def tags_block(p):
    kws = p.get("keywords", [])
    if not kws:
        return ""
    cat = (f'<p class="tags-cat">Filed under <a href="{CAT_URLS[p["category"]]}">{esc(p["category"])}</a>'
           f' · <a href="/blog/">All MFA Insights</a></p>') if p.get("category") in CAT_URLS else ""
    return ('<div class="tags"><span class="tags-k">Topics covered</span><ul>'
            + "".join(f"<li>{esc(tag_label(k))}</li>" for k in kws) + "</ul>" + cat + "</div>")


# ---------- Key dates (savable calendar) ----------
def _ics_text(t):
    return (t.replace("\\", "\\\\").replace(";", r"\;").replace(",", r"\,").replace("\n", r"\n"))


def _ics_fold(line):
    if len(line.encode("utf-8")) <= 74:
        return line
    out, cur = [], b""
    for ch in line:
        e = ch.encode("utf-8")
        if len(cur) + len(e) > 73:
            out.append(cur.decode("utf-8"))
            cur = b""
        cur += e
    out.append(cur.decode("utf-8"))
    return "\r\n ".join(out)


def ics_calendar(events, name):
    """events: [{date, title, note, url, uid}] -> RFC 5545 all-day events with a 7-day reminder."""
    from datetime import timedelta
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Merchant Financial Advisory//MFA Insights//EN",
         "CALSCALE:GREGORIAN", "METHOD:PUBLISH", f"X-WR-CALNAME:{_ics_text(name)}", "X-WR-TIMEZONE:America/New_York",
         "REFRESH-INTERVAL;VALUE=DURATION:P1D", "X-PUBLISHED-TTL:P1D"]
    for e in events:
        d = datetime.fromisoformat(e["date"]).date()
        desc = (e.get("note", "") + ("\n\n" if e.get("note") else "") + "Details: " + e["url"]
                + "\nGeneral information, not tax advice. Merchant Financial Advisory, mfa-advisory.com")
        L += ["BEGIN:VEVENT", f"UID:{e['uid']}", f"DTSTAMP:{stamp}",
              f"DTSTART;VALUE=DATE:{d:%Y%m%d}", f"DTEND;VALUE=DATE:{d + timedelta(days=1):%Y%m%d}",
              f"SUMMARY:{_ics_text(e['title'])}", f"DESCRIPTION:{_ics_text(desc)}", f"URL:{e['url']}",
              "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", f"DESCRIPTION:{_ics_text(e['title'])}",
              "TRIGGER:-P7D", "END:VALARM", "END:VEVENT"]
    L.append("END:VCALENDAR")
    return "\r\n".join(_ics_fold(x) for x in L) + "\r\n"


def post_events(p):
    url = f"{BASE}/blog/{p['slug']}/"
    return [{"date": k["date"], "title": k["title"], "note": k.get("note", ""), "url": url,
             "uid": k.get("uid") or f"{p['slug']}-{i}@mfa-advisory.com", "idx": i} for i, k in enumerate(p.get("keyDates", []))]


def gcal_link(e):
    from datetime import timedelta
    from urllib.parse import urlencode
    d = datetime.fromisoformat(e["date"]).date()
    return "https://calendar.google.com/calendar/render?" + urlencode({
        "action": "TEMPLATE", "text": e["title"], "dates": f"{d:%Y%m%d}/{d + timedelta(days=1):%Y%m%d}",
        "details": (e.get("note", "") + "\n\nDetails: " + e["url"]).strip()})


FEED_HTTPS = BASE + "/newsletter/mfa-key-dates.ics"
FEED_WEBCAL = "webcal://mfa-advisory.com/newsletter/mfa-key-dates.ics"


def outlook_link(e, work=False):
    """Outlook.com (personal) or Outlook on the web / Microsoft 365 (work) 'add event' deeplink, all-day."""
    from datetime import timedelta
    from urllib.parse import urlencode
    d = datetime.fromisoformat(e["date"]).date()
    host = "https://outlook.office.com" if work else "https://outlook.live.com"
    return host + "/calendar/0/deeplink/compose?" + urlencode({
        "path": "/calendar/action/compose", "rru": "addevent", "subject": e["title"],
        "body": (e.get("note", "") + "\n\nDetails: " + e["url"]).strip(),
        "startdt": f"{d:%Y-%m-%d}", "enddt": f"{d + timedelta(days=1):%Y-%m-%d}", "allday": "true"})


def event_ics_url(e):
    """Single-event .ics (written by build_post) for Apple Calendar, Outlook desktop and anything else."""
    return f'{e["url"]}dates/{e["idx"] + 1}.ics'


ICO_CAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M12 13v5M9.5 15.5h5"/></g></svg>'


def add_to_cal(e):
    """'Add to calendar' menu (native <details>, works without JS)."""
    items = [("Apple Calendar", event_ics_url(e), True), ("Google Calendar", gcal_link(e), False),
             ("Outlook.com", outlook_link(e), False), ("Outlook / Microsoft 365", outlook_link(e, True), False),
             ("Other calendar (.ics)", event_ics_url(e), True)]
    links = "".join(f'<a href="{esc(h)}"{" download" if dl else " target=\"_blank\" rel=\"noopener\""}>{lbl}</a>' for lbl, h, dl in items)
    return f'<details class="kd-add"><summary>{ICO_CAL}<span>Add to calendar</span></summary><div class="kd-menu" role="menu">{links}</div></details>'


def subscribe_menu(label="Subscribe to every MFA key date", cls="btn btn-line-ink"):
    from urllib.parse import quote
    items = [("Apple Calendar (iPhone, Mac)", FEED_WEBCAL),
             ("Google Calendar", "https://calendar.google.com/calendar/r?cid=" + quote(FEED_WEBCAL, safe="")),
             ("Outlook.com", "https://outlook.live.com/calendar/0/addfromweb?url=" + quote(FEED_HTTPS, safe="") + "&name=" + quote("MFA key tax dates")),
             ("Outlook / Microsoft 365", "https://outlook.office.com/calendar/0/addfromweb?url=" + quote(FEED_HTTPS, safe="") + "&name=" + quote("MFA key tax dates")),
             ("Copy the calendar link", FEED_HTTPS)]
    links = "".join(f'<a href="{esc(h)}" target="_blank" rel="noopener"{" data-copy" if "Copy" in l else ""}>{l}</a>' for l, h in items)
    return f'<details class="kd-add kd-sub"><summary class="{cls}">{ICO_CAL}<span>{label}</span></summary><div class="kd-menu" role="menu">{links}</div></details>'


def keydates_block(p):
    ev = post_events(p)
    if not ev:
        return ""
    rows = "".join(
        f'<li><span class="kd-d">{datetime.fromisoformat(e["date"]):%a, %b %-d, %Y}</span>'
        f'<span class="kd-t"><b>{esc(e["title"])}</b>{(" " + esc(e["note"])) if e["note"] else ""}</span>'
        f'{add_to_cal(e)}</li>' for e in ev)
    return f"""<section class="keydates" aria-label="Key dates">
  <h2>Save the key dates</h2>
  <ul class="kd-list">{rows}</ul>
  <div class="kd-btns"><a class="btn btn-ink" href="key-dates.ics" download>Add all these dates</a>
  {subscribe_menu()}</div>
  <p class="kd-note">"Add all these dates" downloads one file that opens in Apple Calendar, Outlook or Google Calendar (in Google, use Settings, then Import). Subscribing works with Apple, Google and Outlook and updates itself whenever we publish a new deadline.</p>
</section>"""


# ---------- Newsletter signup / unsubscribe ----------
NL_JS = """<script>
(function(){document.querySelectorAll('form.nl-f').forEach(function(f){var st=f.querySelector('.nl-st');
var b=f.querySelector('button'),l=b.textContent,ok=f.parentNode.querySelector('.nl-done');
function done(){b.disabled=false;b.textContent=l;if(ok)ok.hidden=false;if(f.dataset.kind==='unsubscribe'){f.style.display='none';return;}
try{if(window.gtag)gtag('event','sign_up',{method:'newsletter',page_path:location.pathname});}catch(e){}
f.reset();st.textContent='';if(f.email)f.email.blur();}
f.addEventListener('input',function(){if(ok&&!ok.hidden&&f.dataset.kind!=='unsubscribe')ok.hidden=true;});
f.addEventListener('submit',function(e){e.preventDefault();if(f._honey&&f._honey.value)return;if(!f.checkValidity()){f.reportValidity();return;}
b.disabled=true;b.textContent='Sending\\u2026';
var unsub=f.dataset.kind==='unsubscribe';
function fail(){st.textContent='Couldn\\u2019t send. Please email %(email)s with the word '+(unsub?'UNSUBSCRIBE':'SUBSCRIBE')+'.';b.disabled=false;b.textContent=l;}
if(unsub){var d=new FormData(f);d.append('page',location.href);d.append('_captcha','false');d.append('_template','table');
 d.append('_subject','Newsletter UNSUBSCRIBE: '+(f.email.value||''));d.append('list','MFA Insights');
 fetch('%(unsub)s',{method:'POST',headers:{'Accept':'application/json'},body:d}).then(function(r){if(!r.ok)throw 0;return r.json();})
 .then(function(j){if(j.success===false||j.success==='false')throw 0;done();}).catch(fail);return;}
var m=new URLSearchParams();m.append('fields[email]',f.email.value.trim());if(f.name&&f.name.value)m.append('fields[name]',f.name.value.trim());
m.append('ml-submit','1');m.append('anticsrf','true');
fetch('%(ml)s',{method:'POST',headers:{'Accept':'application/json'},body:m}).then(function(r){return r.json();})
.then(function(j){if(j&&j.success===false)throw 0;done();})
.catch(function(){fetch('%(ml)s',{method:'POST',mode:'no-cors',body:m}).then(done).catch(fail);});});});})();
</script>""" % {"ml": NEWSLETTER_ENDPOINT, "unsub": UNSUB_ENDPOINT, "email": EMAIL}


def nl_form(kind="subscribe", variant=""):
    if kind == "unsubscribe":
        return f"""<form class="nl-f {variant}" data-kind="unsubscribe" novalidate>
  <label>Email address<input name="email" type="email" autocomplete="email" required/></label>
  <label>Anything we could do better? (optional)<input name="reason"/></label>
  <input class="ask-hp" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true"/>
  <button class="btn btn-ink" type="submit">Unsubscribe me</button>
  <p class="nl-st" role="status" aria-live="polite"></p>
</form>
<p class="nl-done" hidden>You're unsubscribed and won't get any more {NEWSLETTER_NAME} emails. If you change your mind, you can sign up again any time.</p>"""
    return f"""<form class="nl-f {variant}" data-kind="subscribe" novalidate>
  <div class="nl-row"><label>First name<input name="name" autocomplete="given-name"/></label><label>Email<input name="email" type="email" autocomplete="email" required/></label></div>
  <input class="ask-hp" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true"/>
  <button class="btn btn-gold" type="submit">Subscribe</button>
  <p class="nl-fine">Up to 3 short emails a week. Unsubscribe from any email in one click. We never sell or share your address. <a href="/privacy">Privacy Policy</a>.</p>
  <p class="nl-st" role="status" aria-live="polite"></p>
</form>
<p class="nl-done" hidden>Almost done: check your inbox and click the confirmation link to join {NEWSLETTER_NAME}. (If you don't see it in a minute, check Promotions or Spam.)</p>"""


def nl_box(h2="Get key tax dates and new articles by email",
           text="Every new MFA Insights article, the IRS, New Jersey and New York deadlines that matter, and a calendar you can save. For individuals and small and mid-sized businesses."):
    return f"""<section class="nl-box" aria-label="Subscribe to {NEWSLETTER_NAME}">
  <span class="eyebrow">MFA Insights newsletter</span>
  <h2>{h2}</h2>
  <p>{text}</p>
  {nl_form("subscribe", "nl-dark")}
</section>"""


def build_newsletter_pages(posts):
    nl = SITE / "newsletter"
    (nl / "unsubscribe").mkdir(parents=True, exist_ok=True)
    events = sorted((e for p in posts for e in post_events(p)), key=lambda e: e["date"])
    with open(nl / "mfa-key-dates.ics", "w", encoding="utf-8", newline="") as fh:
        fh.write(ics_calendar(events, "MFA Key Tax & Accounting Dates"))
    today = datetime.now(timezone.utc).date().isoformat()
    upcoming = [e for e in events if e["date"] >= today][:8]
    up = "".join(f'<li><span class="kd-d">{datetime.fromisoformat(e["date"]):%a, %b %-d, %Y}</span><span class="kd-t"><b>{esc(e["title"])}</b></span>'
                 f'<a class="kd-g" href="{esc(e["url"])}">Read more</a></li>' for e in upcoming)
    recent = "".join(f'<li><a href="/blog/{p["slug"]}/"><b>{esc(p["title"])}</b></a> <span class="m">{p["dt"]:%b %-d, %Y}</span></li>' for p in posts[:5])
    desc = ("MFA Insights by email: new tax, accounting and QuickBooks articles, key IRS, New Jersey and New York "
            "deadlines, and a key-dates calendar you can save.")
    ldn = seo.graph(BASE + "/newsletter/", "MFA Insights newsletter", desc, crumb=[("Home", BASE + "/"), ("Insights", BASE + "/blog/"), ("Newsletter", BASE + "/newsletter/")],
                    modified=posts[0]["date"] if posts else None)
    page = f"""{head("MFA Insights Newsletter: Tax Dates & QuickBooks Tips", desc, BASE + "/newsletter/", BASE + "/apple-touch-icon.png", seo.script(ldn))}
<body>{nav("blog")}
<header class="ahead"><div class="wrap"><div class="crumbs"><a href="/">Home</a> / <a href="/blog/">Insights</a> / Newsletter</div>
<span class="eyebrow">Newsletter</span><h1>MFA Insights, in your inbox</h1>
<p class="dek">New articles, the tax and accounting dates that matter, and a calendar you can save. Plain English, no hype, for individuals and small and mid-sized businesses.</p></div></header>
<main><article class="article nl-page">
{nl_box()}
<h2>What you'll get</h2>
<ul><li><strong>Each new article</strong> on IRS and federal tax, New Jersey and New York tax, tax planning, accrual accounting, bookkeeping and QuickBooks, with the key points in your inbox and the full article one click away.</li>
<li><strong>Key dates</strong> you can add to Apple, Google or Outlook calendars in one click.</li>
<li><strong>A live MFA key-dates calendar</strong> you can subscribe to in Apple Calendar, Outlook or Google Calendar. It updates itself: new deadlines appear and changed dates move automatically.</li></ul>
<h2 id="calendar">Upcoming key dates</h2>
{f'<ul class="kd-list">{up}</ul>' if up else '<p>New dates are added with each article.</p>'}
<div class="kd-btns">{subscribe_menu("Subscribe to the key-dates calendar", "btn btn-ink")}<a class="btn btn-line-ink" href="/newsletter/mfa-key-dates.ics" download>Download .ics</a></div>
<h2>Latest articles</h2><ul class="nl-recent">{recent}</ul>
<p class="disclaimer">Newsletter content is general information, not tax, accounting, legal or financial advice. Unsubscribe any time from the link in any email or at <a href="/newsletter/unsubscribe/">mfa-advisory.com/newsletter/unsubscribe</a>.</p>
</article></main>
{FOOT}{NL_JS}</body></html>"""
    (nl / "index.html").write_text(page, encoding="utf-8")
    un = f"""{head("Unsubscribe | MFA Insights", "Unsubscribe from the MFA Insights newsletter.", BASE + "/newsletter/unsubscribe/", BASE + "/apple-touch-icon.png", '<meta name="robots" content="noindex"/>')}
<body>{nav("blog")}
<header class="ahead"><div class="wrap"><span class="eyebrow">Newsletter</span><h1>Unsubscribe from MFA Insights</h1>
<p class="dek">Sorry to see you go. Confirm your email below and we'll take you off the list.</p></div></header>
<main><article class="article"><section class="ask">{nl_form("unsubscribe")}</section>
<p>Prefer email? Write to <a href="mailto:{EMAIL}?subject=Unsubscribe">{EMAIL}</a> with the subject "Unsubscribe".</p></article></main>
{FOOT}{NL_JS}
<script>(function(){{var q=new URLSearchParams(location.search).get('e');if(q){{var i=document.querySelector('form.nl-f input[name=email]');if(i)i.value=q;}}}})();</script>
</body></html>"""
    (nl / "unsubscribe" / "index.html").write_text(un, encoding="utf-8")


def webp_imgs(p, body):
    """Serve in-post PNG/JPG images (<img src="cover.png">) as WebP; download links keep the original file."""
    folder = ROOT / "site" / "blog" / p["slug"]

    def sub(m):
        name = m.group(2)
        src = folder / name
        webp = src.with_suffix(".webp")
        try:
            if src.exists() and (not webp.exists() or webp.stat().st_mtime < src.stat().st_mtime):
                from PIL import Image
                im = Image.open(src)
                im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
                im.save(webp, "WEBP", quality=82, method=6)
            if webp.exists():
                return m.group(1) + webp.name + '"'
        except Exception:
            pass
        return m.group(0)
    return re.sub(r'(<img\b[^>]*?\bsrc=")([\w.-]+\.(?:png|jpe?g))"', sub, body)


def root_relative(p, html):
    """Make in-post file links root-relative (/blog/<slug>/cover.webp). A bare "cover.webp" breaks when a crawler or
    preview reads the page at /blog/<slug> (no slash): it asks for /blog/cover.webp, /blog/<slug>.pdf or
    /blog/key-dates.ics and gets a 404 (Cloudflare, Nov 13-20: 26 such hits)."""
    base = f"/blog/{p['slug']}/"
    return re.sub(r'\b(src|href)="(?![a-z][a-z0-9+.-]*:|/|#|\?|\.)([\w-]+(?:/[\w-]+)*\.(?:webp|png|jpe?g|gif|svg|pdf|ics))"',
                  lambda m: f'{m.group(1)}="{base}{m.group(2)}"', html)


def build_post(p):
    A = {**AUTHOR, **p.get("author", {})}
    url = f"{BASE}/blog/{p['slug']}/"
    img = url + p["og"]
    ttl, mdesc = post_tags(p)
    words = len(re.sub(r"<[^>]+>", " ", p["body"]).split())
    post_node = {"@type": "BlogPosting", "@id": url + "#article", "headline": p["title"], "description": p["description"],
                 "datePublished": p["date"], "dateModified": p.get("updated", p["date"]),
                 "image": {"@type": "ImageObject", "url": img, "width": 1200, "height": 630},
                 "mainEntityOfPage": {"@id": url + "#webpage"}, "isPartOf": {"@id": BASE + "/blog/#blog"}, "inLanguage": "en-US",
                 "articleSection": p["category"], "wordCount": words, "keywords": ", ".join(p.get("keywords", [])),
                 "author": person_ld(A), "publisher": {"@id": seo.ORG_ID},
                 "citation": [{"@type": "CreativeWork", "name": s["title"], "url": s["url"]} for s in p["sources"]]}
    prods = post_products(p)
    ld = seo.graph(url, p["title"], mdesc, post_node, BLOG_NODE, faq_schema(p["body"]), *[seo.product_node(x) for x in prods], kind="WebPage",
                   crumb=[("Home", BASE + "/"), ("Insights", BASE + "/blog/")]
                         + ([(p["category"], BASE + CAT_URLS[p["category"]])] if p["category"] in CAT_URLS else []) + [(p["title"], url)],
                   modified=p.get("updated", p["date"]),
                   extra={"mainEntity": {"@id": url + "#article"}, "primaryImageOfPage": {"@type": "ImageObject", "url": img}})
    extra = (f'<meta property="article:published_time" content="{p["date"]}"/>'
             f'<meta property="article:modified_time" content="{p.get("updated", p["date"])}"/>'
             f'<meta property="article:section" content="{esc(p["category"])}"/>'
             f'<meta property="article:author" content="{A["url"]}"/>'
             + "".join(f'<meta property="article:tag" content="{esc(tag_label(k))}"/>' for k in p.get("keywords", []))
             + f'{seo.script(ld)}')
    sources = "".join(f'<li><a href="{esc(s["url"])}" target="_blank" rel="noopener">{esc(s["title"])}</a></li>'
                      for s in p["sources"])
    nice = p["dt"].strftime("%B %-d, %Y")
    if p.get("updated", p["date"]) > p["date"]:  # readers and AI answers both look for a visible, current date
        nice += "</span><span><b>Updated " + datetime.fromisoformat(p["updated"]).strftime("%B %-d, %Y") + "</b>"
    asof = datetime.fromisoformat(p.get("factsAsOf", p["date"])).strftime("%B %-d, %Y")
    page = f'''{head(ttl, mdesc, url, img, extra, p.get("keywords"), "article")}
<body>{nav("blog")}
<header class="ahead"><div class="wrap">
  <div class="crumbs"><a href="/">Home</a> / <a href="/blog/">Insights</a> / {f'<a href="{CAT_URLS[p["category"]]}">{esc(p["category"])}</a>' if p["category"] in CAT_URLS else esc(p["category"])}</div>
  <span class="eyebrow">{esc(p["category"])}</span>
  <h1>{esc(p["title"])}</h1>
  <p class="dek">{esc(p["dek"])}</p>
  <div class="ameta"><span>By <a class="byline" href="{A["url"]}" rel="author"><b>{esc(A["name"])}, {esc(A["credential"])}</b></a></span><span>{nice}</span><span>{p["minutes"]} min read</span></div>
  {share_bar(p, url, "share-dark")}
</div></header>
<main><article class="article">
{ui_kit.accordionize_faqs(with_help(p, webp_imgs(p, p["body"])))}
{service_link(p)}{products_box(p)}{related_box(p)}{help_box(p, "end")}
{keydates_block(p)}
{tags_block(p)}
<div class="share-end"><p>Found this useful? Share it with someone who's dealing with the same thing.</p>{share_bar(p, url)}</div>
{nl_box()}
{ask_box(p)}
{author_box(A)}
<section class="sources"><h2>Sources</h2><ul>{sources}</ul>
<p class="disclaimer">Facts checked against the sources above as of {asof}. {DISCLAIMER}</p></section>
</article>
{cta(p)}</main>
{audience_strip(p)}{FOOT}{SHARE_JS}{NL_JS}{GUMROAD_JS if any(x.get("via") == "gumroad" for x in prods) else ""}</body></html>'''
    page = root_relative(p, page)
    out = SITE / "blog" / p["slug"] / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding="utf-8")
    if p.get("keyDates"):
        with open(out.parent / "key-dates.ics", "w", encoding="utf-8", newline="") as fh:
            fh.write(ics_calendar(post_events(p), p["title"]))
        (out.parent / "dates").mkdir(exist_ok=True)
        for e in post_events(p):
            with open(out.parent / "dates" / f'{e["idx"] + 1}.ics', "w", encoding="utf-8", newline="") as fh:
                one = ics_calendar([e], e["title"])   # a single event to import, not a subscription calendar
                fh.write("\r\n".join(l for l in one.split("\r\n") if not l.startswith(("X-WR-CALNAME", "REFRESH-INTERVAL", "X-PUBLISHED-TTL", "X-WR-TIMEZONE"))))


def thumb(p):
    """Card/list thumbnail: an 800px WebP made from the post's og image (og.png stays for social previews)."""
    src = ROOT / "site" / "blog" / p["slug"] / p["og"]
    webp = src.with_name(src.stem + "-card.webp")
    try:
        if src.exists() and (not webp.exists() or webp.stat().st_mtime < src.stat().st_mtime):
            from PIL import Image
            im = Image.open(src).convert("RGB")
            im.thumbnail((800, 800))
            im.save(webp, "WEBP", quality=80, method=6)
        if webp.exists():
            return f"/blog/{p['slug']}/{webp.name}"
    except Exception:
        pass
    return f"/blog/{p['slug']}/{p['og']}"


def post_summary(p):
    """Short BlogPosting node for listing pages (blog index, author page, category pages); the full node lives on the post."""
    u = f'{BASE}/blog/{p["slug"]}/'
    return {"@type": "BlogPosting", "@id": u + "#article", "headline": p["title"], "url": u, "datePublished": p["date"],
            "dateModified": p.get("updated", p["date"]), "image": u + p["og"], "articleSection": p["category"],
            "author": {"@id": seo.PERSON_ID}}


TOPIC_CATEGORY = {"Tax Filing & Deadlines": "Tax Deadlines", "Tax Planning": "Tax Planning", "Bookkeeping Best Practices": "Bookkeeping"}


def topic_li(t):
    c = TOPIC_CATEGORY.get(t)
    return f'<li><a href="{CAT_URLS[c]}">{esc(t)}</a></li>' if c in CAT_URLS else f"<li>{esc(t)}</li>"


def build_index(posts):
    cards = "".join(f'''<a class="pcard" href="/blog/{p["slug"]}/">
  <div class="thumb"><img src="{thumb(p)}" alt="{esc(p["coverAlt"])}" loading="lazy" decoding="async" width="1200" height="630"/></div>
  <div class="body"><span class="meta">{esc(p["category"])} · {p["dt"].strftime("%b %-d, %Y")}</span>
  <h2>{esc(p["title"])}</h2><p>{esc(p["description"])}</p><span class="more">Read the article →</span></div></a>''' for p in posts)
    desc = BLOG_DESC
    og = f'{BASE}/blog/{posts[0]["slug"]}/{posts[0]["og"]}' if posts else BASE + "/apple-touch-icon.png"
    ldx = seo.graph(BASE + "/blog/", "MFA Insights: Tax, Accounting & QuickBooks Tips", INDEX_DESC,
                    {**BLOG_NODE, "blogPost": [post_summary(p) for p in posts]},
                    kind="CollectionPage", crumb=[("Home", BASE + "/"), ("Insights", BASE + "/blog/")],
                    modified=posts[0].get("updated", posts[0]["date"]) if posts else None)
    page = f'''{head("MFA Insights: Tax, Accounting & QuickBooks Tips", INDEX_DESC, BASE + "/blog/", og, seo.script(ldx))}
<body>{nav("blog")}
<header class="bhero"><div class="wrap"><span class="eyebrow">MFA Insights</span>
<h1>Tax, accounting &amp; QuickBooks, <em>made usable.</em></h1>
<p>Practical guidance for individuals and small and mid-sized businesses, from filing deadlines and tax planning to accrual accounting, clean books and getting more out of QuickBooks.</p>
<ul class="topics" aria-label="Topics we cover">{"".join(topic_li(t) for t in TOPICS)}</ul></div></header>
<main class="wrap plist">{cards}</main>
<div class="wrap nl-wrap">{nl_box()}</div>
{cta({"title": "Question from the MFA blog", "ctaHeadline": "Have a question about your taxes, books, or QuickBooks?", "ctaTopic": "your taxes, accounting, or QuickBooks setup"})}
{FOOT}{NL_JS}</body></html>'''
    (SITE / "blog" / "index.html").write_text(page, encoding="utf-8")


# Category pages (/blog/category/<slug>/): one per category with 2+ posts. Each post links to its category from the
# breadcrumb and the "Topics covered" block, so readers and crawlers can browse a topic. Keyword tags stay unlinked on
# purpose: one page per keyword would be dozens of thin pages.
CATEGORY_INFO = {
    "Tax Planning": ("Tax Planning Guides for Individuals & Small Business | MFA",
                     "Plain-English tax planning guides from MFA: entity choice, estimated taxes, deductions and year-end moves for "
                     "individuals and small businesses.",
                     "Tax planning guides for individuals and small and mid-sized business owners: entity choice, estimated taxes, "
                     "deductions and what to do before year end.", "/services/#tax-planning"),
    "Tax Deadlines": ("Tax Deadlines & Filing Guides: IRS, NJ and NY | MFA",
                      "IRS, New Jersey and New York tax deadlines, extensions and late-filing rules, with the dates to save, from "
                      "MFA Insights.",
                      "IRS, New Jersey and New York filing deadlines, extensions and penalties, explained with the dates you need "
                      "to save.", "/services/#tax-preparation"),
    "Bookkeeping": ("Bookkeeping Guides for Small Businesses | MFA Insights",
                    "Bookkeeping guides for small businesses from MFA: clean books, write-offs, records and the routines that hold "
                    "up at tax time.",
                    "Bookkeeping guides for small businesses: clean books, write-offs, records and routines that hold up at tax "
                    "time.", "/services/#bookkeeping"),
}


CAT_URLS = {}   # category -> page path, filled in __main__ before posts are built


def cat_slug(c):
    return re.sub(r"[^a-z0-9]+", "-", c.lower()).strip("-")


def category_url(posts, c):
    """Path of the category page, or None when the category has fewer than 2 posts (no page is built)."""
    if c in CATEGORY_INFO and sum(1 for p in posts if p["category"] == c) >= 2:
        return f"/blog/category/{cat_slug(c)}/"
    return None


def post_card(p):
    return f'''<a class="pcard" href="/blog/{p["slug"]}/">
  <div class="thumb"><img src="{thumb(p)}" alt="{esc(p["coverAlt"])}" loading="lazy" decoding="async" width="1200" height="630"/></div>
  <div class="body"><span class="meta">{esc(p["category"])} · {p["dt"].strftime("%b %-d, %Y")}</span>
  <h2>{esc(p["title"])}</h2><p>{esc(p["description"])}</p><span class="more">Read the article →</span></div></a>'''


def build_categories(posts):
    out = []
    for c, (ttl, desc, intro, svc) in CATEGORY_INFO.items():
        path = category_url(posts, c)
        if not path:
            continue
        mine = [p for p in posts if p["category"] == c]
        url = BASE + path
        ld = seo.graph(url, ttl.split(" | ")[0], desc,
                       {"@type": "ItemList", "@id": url + "#list", "name": f"{c} articles", "numberOfItems": len(mine),
                        "itemListElement": [{"@type": "ListItem", "position": i, "url": f'{BASE}/blog/{p["slug"]}/', "name": p["title"]}
                                            for i, p in enumerate(mine, 1)]},
                       {**BLOG_NODE, "blogPost": [post_summary(p) for p in mine]},
                       kind="CollectionPage", crumb=[("Home", BASE + "/"), ("Insights", BASE + "/blog/"), (c, url)],
                       modified=max(p.get("updated", p["date"]) for p in mine),
                       extra={"mainEntity": {"@id": url + "#list"}, "isPartOf": {"@id": BASE + "/blog/#blog"}})
        og = f'{BASE}/blog/{mine[0]["slug"]}/{mine[0]["og"]}'
        others = "".join(f'<li><a href="{u}">{esc(k)}</a></li>' for k in CATEGORY_INFO
                         for u in [category_url(posts, k)] if u and k != c)
        kw = [c.lower(), f"{c.lower()} guides", "small business taxes", "New Jersey and New York"]
        page = f'''{head(ttl, desc, url, og, seo.script(ld), kw)}
<body>{nav("blog")}
<header class="bhero"><div class="wrap"><div class="crumbs"><a href="/">Home</a> / <a href="/blog/">Insights</a> / {esc(c)}</div>
<span class="eyebrow">MFA Insights</span>
<h1>{esc(c)} <em>guides</em></h1>
<p>{esc(intro)} Need it handled for you? See <a href="{svc}">our {esc(c.lower())} services</a>.</p>
<ul class="topics" aria-label="Other topics"><li><a href="/blog/">All articles</a></li>{others}</ul></div></header>
<main class="wrap plist">{"".join(post_card(p) for p in mine)}</main>
<div class="wrap nl-wrap">{nl_box()}</div>
{cta({"title": f"Question from the MFA blog: {c}", "ctaHeadline": "Have a question about your taxes, books, or QuickBooks?", "ctaTopic": "your taxes, accounting, or QuickBooks setup"})}
{FOOT}{NL_JS}</body></html>'''
        f = SITE / path.strip("/") / "index.html"
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(page, encoding="utf-8")
        out.append(path)
    return out


def build_feed(posts):
    items = "".join(f'''<item><title>{esc(p["title"])}</title><link>{BASE}/blog/{p["slug"]}/</link>
<guid isPermaLink="true">{BASE}/blog/{p["slug"]}/</guid><pubDate>{format_datetime(p["dt"])}</pubDate>
<category>{esc(p["category"])}</category><description>{esc(p["description"])}</description>
<enclosure url="{BASE}/blog/{p["slug"]}/{p["og"]}" type="image/png" length="0"/></item>''' for p in posts)
    feed = f'''<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>MFA Insights</title><link>{BASE}/blog/</link>
<atom:link href="{BASE}/blog/feed.xml" rel="self" type="application/rss+xml"/>
<description>{esc(BLOG_DESC)}</description>
<language>en-us</language>{items}</channel></rss>'''
    (SITE / "blog" / "feed.xml").write_text(feed, encoding="utf-8")


def build_pages():
    out = []
    for f in sorted(PAGES_DIR.glob("*.html")):
        m = re.match(r"\s*<!--meta\s*(\{.*?\})\s*-->\s*(.*)\Z", f.read_text(encoding="utf-8"), re.S)
        meta, body = json.loads(m.group(1)), m.group(2).strip()
        # Cloudflare Pages serves privacy.html at /privacy and 308-redirects /privacy.html there, so the canonical,
        # sitemap and every internal link use the bare path (a canonical that redirects wastes crawls and confuses AI fetchers).
        url = f"{BASE}/{meta['slug']}"
        upd = datetime.fromisoformat(meta["updated"]).strftime("%B %-d, %Y")
        ldp = seo.graph(url, meta["title"], meta["description"], crumb=[("Home", BASE + "/"), (meta["title"], url)], modified=meta["updated"])
        page = f'''{head(meta["title"] + " | Merchant Financial Advisory", meta["description"], url, BASE + "/apple-touch-icon.png", seo.script(ldp))}
<body>{nav("")}
<header class="ahead"><div class="wrap"><div class="crumbs"><a href="/">Home</a> / {esc(meta["title"])}</div>
<span class="eyebrow">Legal</span><h1>{esc(meta["title"])}</h1><div class="ameta"><span>Last updated {upd}</span></div></div></header>
<main><article class="article legalpage">{body}</article></main>
{FOOT}</body></html>'''
        (SITE / f"{meta['slug']}.html").write_text(page, encoding="utf-8")
        out.append(meta)
    return out


def build_latest(posts, n=5):
    data = [{"title": p["title"], "url": f"/blog/{p['slug']}/", "date": p["date"], "category": p["category"],
             "thumb": thumb(p), "description": p["description"]} for p in posts[:n]]
    (SITE / "blog" / "latest.json").write_text(json.dumps({"posts": data}, indent=1), encoding="utf-8")


def build_author(posts):
    a = AUTHOR
    url = a["url"]
    mine = [p for p in posts if {**AUTHOR, **p.get("author", {})}["name"] == a["name"]]
    items = "".join(f'<li><a href="/blog/{p["slug"]}/"><span class="m">{esc(p["category"])} · {p["dt"].strftime("%b %-d, %Y")}</span>'
                    f'<b>{esc(p["title"])}</b><span class="d">{esc(p["description"])}</span></a></li>' for p in mine)
    person = person_ld(a)
    person.update({"description": ("Zain Merchant, ACCA, is the founder and principal of Merchant Financial Advisory, a Princeton, New Jersey "
                                    "accounting, tax and advisory firm. He previously worked on audit and internal-controls engagements at Big Four firms."),
                   "image": BASE + "/apple-touch-icon.png", "address": seo.address(), "mainEntityOfPage": {"@id": url + "#webpage"},
                   "knowsAbout": ["Tax preparation", "Tax planning", "Accrual accounting", "Bookkeeping", "QuickBooks Online",
                                  "Form 1099 reporting", "Financial reporting", "Internal controls", "SOX compliance", "Audit"]})
    desc = ("Zain Merchant, ACCA, is the Princeton, NJ founder of Merchant Financial Advisory, writing on tax deadlines, 1099s, "
            "accrual accounting and QuickBooks.")
    ld = seo.graph(url, f'{a["name"]}, {a["credential"]}', desc, person, crumb=[("Home", BASE + "/"), ("Insights", BASE + "/blog/"), (a["name"], url)],
                   kind="ProfilePage", extra={"mainEntity": {"@id": url + "#person"}, "about": {"@id": url + "#person"},
                                              "hasPart": [post_summary(p) for p in mine]})
    li_btn = f'<a class="btn btn-gold" href="{a["linkedin"]}" target="_blank" rel="noopener me">{LI_ICON}Connect on LinkedIn</a>'
    page = f"""{head(f'{a["name"]}, ACCA | Accountant in Princeton, NJ | MFA', desc, url,
                 BASE + "/apple-touch-icon.png", seo.script(ld), None, "profile")}
<body>{nav("blog")}
<header class="ahead aprofile"><div class="wrap">
  <div class="crumbs"><a href="/">Home</a> / <a href="/blog/">Insights</a> / Authors</div>
  <div class="ap-row"><div class="ap-av" aria-hidden="true">ZM</div><div>
  <span class="eyebrow">Author</span>
  <h1>{esc(a["name"])}, {esc(a["credential"])}</h1>
  <p class="dek">Founder &amp; Principal of Merchant Financial Advisory, an accounting, tax and business solutions provider in Princeton, New Jersey, serving individuals and small and mid-sized businesses nationwide.</p>
  <div class="cta-btns">{li_btn}<a class="btn btn-line" href="/book/">Book a consultation</a></div></div></div>
</div></header>
<main><article class="article">
<h2>About Zain</h2>
<p>Zain Merchant is an ACCA-qualified accountant and the founder of Merchant Financial Advisory (MFA). He has 10 years of accounting, audit and tax experience. Before starting MFA, he worked at PwC in New York on audits, SOX and internal-controls engagements for Fortune 500 financial services clients, with a rotation through tax, and spent a short period at EY.</p>
<p>Today he helps individuals, freelancers and small and mid-sized businesses keep accurate, accrual-basis books, stay on top of IRS and New Jersey filing deadlines, and get more out of QuickBooks. He is a certified QuickBooks ProAdvisor.</p>
<h2>What Zain writes about</h2>
<ul><li>Tax filing deadlines, IRS updates and New Jersey tax rules</li><li>Form 1099s, W-9s and year-end compliance</li><li>Accrual accounting, month-end close and clean books</li><li>QuickBooks Online tips, setup and cleanups</li><li>Tax planning for business owners and the self-employed</li></ul>
<h2>Articles by {esc(a["name"])}</h2>
<ul class="alist">{items}</ul>
<h2>Connect</h2>
<p><a href="{a["linkedin"]}" target="_blank" rel="noopener me">LinkedIn</a> · <a href="https://www.upwork.com/freelancers/zainmerchant50" target="_blank" rel="noopener me">Upwork</a> · <a href="https://www.fiverr.com/zainmerchant50" target="_blank" rel="noopener me">Fiverr</a> · <a href="mailto:{EMAIL}">{EMAIL}</a></p>
</article></main>
{FOOT}</body></html>"""
    out = SITE / AUTHOR_PATH.strip("/") / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding="utf-8")


# Home page (hand-built site/index.html): its header links, phone sheet, and the menu CSS/JS come from ui_kit.NAV,
# written between <!--nav:...--> markers so the home page and every built page share one menu.
HOME_NAV_CSS = """
.nav .dd-t{color:rgba(255,255,255,.85);transition:color .4s}
.nav .brand{flex-shrink:0}.nav .brand-txt i{white-space:nowrap}
@media (max-width:1320px){.nav-links{gap:28px}}
@media (max-width:1180px){.nav-links{display:none}.burger{display:block}}
body.scrolled .nav .dd-t{color:var(--ink)}
.msheet{justify-content:flex-start;align-items:stretch;gap:0;padding:128px 28px 48px;overflow-y:auto;overscroll-behavior:contain}
.msheet .mnav{width:100%;max-width:520px;margin:0 auto}
.msheet .mnav .mg-a{font-size:27px;padding:12px 2px}
.msheet .msheet-socs{justify-content:center}
"""
HOME_NAV_JS = """<script>document.addEventListener('keydown',function(e){var s=document.getElementById('msheet'),b=document.getElementById('burger');
if(e.key==='Escape'&&s&&b&&s.classList.contains('open')){b.click();b.focus();}});</script>"""


def sync_home_nav():
    f = SITE / "index.html"
    s = f.read_text(encoding="utf-8")
    parts = {"links": ui_kit.nav_links("", home=True), "sheet": ui_kit.nav_mobile("", home=True),
             "css": "<style>" + ui_kit.NAV_CSS + HOME_NAV_CSS + "</style>", "js": ui_kit.NAV_JS + HOME_NAV_JS}
    for k, v in parts.items():
        if f"<!--nav:{k}-->" not in s:
            sys.exit(f"site/index.html: missing <!--nav:{k}--> marker")
        s = re.sub(rf"<!--nav:{k}-->.*?<!--/nav:{k}-->", lambda m: f"<!--nav:{k}-->{v}<!--/nav:{k}-->", s, count=1, flags=re.S)
    f.write_text(s, encoding="utf-8")


# HTML site map (/site-map/): every indexable page, grouped, so people and crawlers can reach all of them in one click.
# Built from seo.discover_pages(), so new pages show up on the next build. Reel idea Dec 26 (lawrenceaiseo "5 things", step 4).
SITE_MAP_PATH = "/site-map/"
SITE_MAP_GROUPS = [
    ("Services", None),
    ("Locations", {"princeton-nj", "new-york-ny", "bergen-county-nj", "union-city-nj", "san-francisco-ca", "bookkeeping"}),
    ("LLC formation by state", {"llc-formation", "llc-annual-report"}),
    ("Tax answers", {"answers"}),
    ("Tools and calculators", {"tools"}),
    ("Insights (blog)", {"blog", "authors"}),
    ("About MFA", {"", "team", "book", "newsletter", "resources", "shop", "privacy", "terms", "disclaimer"}),
]


def build_site_map():
    groups = {g: [] for g, _ in SITE_MAP_GROUPS}
    for u, p in seo.discover_pages():
        path = u[len(BASE):]
        if path == SITE_MAP_PATH:
            continue
        top = path.strip("/").split("/")[0]
        m = re.search(r"<title>(.*?)</title>", p.read_text(encoding="utf-8"), re.S)
        t = html.unescape(m.group(1)).strip() if m else path
        t = re.sub(r"\s*[|·–-]\s*(MFA|Merchant Financial Advisory)\s*$", "", t)
        g = next((g for g, tops in SITE_MAP_GROUPS if tops and top in tops), "Services")
        groups[g].append((path, t))
    url = BASE + SITE_MAP_PATH
    desc = "Every page on mfa-advisory.com in one list: services, NJ and NY locations, LLC formation by state, tax answers, calculators and articles."
    secs = "".join(f'<h2>{esc(g)}</h2><ul class="alist">' + "".join(
        f'<li><a href="{esc(pth)}"><b>{esc(t)}</b></a></li>' for pth, t in sorted(rows, key=lambda r: r[1].lower())) + "</ul>"
        for g, rows in groups.items() if rows)
    ld = seo.graph(url, "Site map", desc, crumb=[("Home", BASE + "/"), ("Site map", url)])
    n = sum(len(r) for r in groups.values())
    page = f"""{head("Site Map | Merchant Financial Advisory", desc, url, BASE + "/apple-touch-icon.png", seo.script(ld))}
<body>{nav("")}
<header class="ahead"><div class="wrap">
  <div class="crumbs"><a href="/">Home</a> / Site map</div>
  <h1>Site map</h1>
  <p class="dek">All {n} pages on mfa-advisory.com, grouped by topic.</p>
</div></header>
<main><article class="article">{secs}</article></main>
{FOOT}</body></html>"""
    out = SITE / SITE_MAP_PATH.strip("/") / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding="utf-8")


def build_sitemap(posts, pages=()):
    """sitemap.xml, robots.txt, llms.txt, llms-full.txt, catalog.json and the home page's JSON-LD: all in tools/seo.py."""
    return seo.build_all(posts)


if __name__ == "__main__":
    posts = load_posts()
    CAT_URLS.update({c: u for c in {p["category"] for p in posts} for u in [category_url(posts, c)] if u})
    for p in posts:
        seo_lint(p)
        build_post(p)
    build_index(posts)
    build_categories(posts)
    build_feed(posts)
    build_latest(posts)
    pages = build_pages()
    build_author(posts)
    build_newsletter_pages(posts)
    sync_home_nav()
    build_site_map()
    build_sitemap(posts, pages)   # last: reads the finished pages
    print(f"Built {len(posts)} post(s): " + ", ".join(p["slug"] for p in posts))
