#!/usr/bin/env python3
"""Builds /services/ (Site session). Moved off the home page at Zain's request (2026-10-20 20:54).

Only Zain-approved prices appear: LLC formation from $150 (+ state fee; raised from $99 by Zain 2026-10-20), Complete Launch $649,
monthly bookkeeping from $300/month (Zain, 2026-10-20). Everything else says "quoted up front".
Never "free", never "CPA", no street address. Customer-facing dates: date only.
"""
import json

import build_blog as B
import seo
import ui_kit
from build_resources import page, write, esc, BASE, cta

ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.2 4.2L19 7"/></svg>'

SERVICES = [
    ("tax-preparation", "Tax Preparation &amp; Filing",
     "Federal and multi-state returns for individuals and businesses: accurate, on time, and with every deduction and credit you're entitled to.",
     ["Individual returns (Form 1040) with Schedule C, E and multi-state filings",
      "Business returns: partnerships (1065), S corporations (1120-S), C corporations (1120)",
      "Federal and state estimated tax calculations, with a payment calendar",
      "1099 preparation and filing for the contractors you pay",
      "Returns for international students, scholars and H-1B workers: Form 1040-NR, Form 8843 and Social Security refund claims",
      "Schedule C returns for artists and creatives: deductions, 1099-K income and quarterly estimates",
      "Extensions filed on time when the numbers aren't ready"],
     "Quoted up front by return type and complexity.",
     [("/international-students/", "International students & H-1B"), ("/artists/", "Artists & creatives"), ("/tools/quarterly-estimated-tax-calculator/", "Quarterly estimated tax calculator"), ("/tools/tax-deadlines-2027/", "2027 tax deadlines")]),
    ("tax-planning", "Tax Planning &amp; Strategy",
     "Year-round planning on your real numbers: entity elections, estimated payments, retirement accounts and deductions.",
     ["Entity and S corporation analysis, including what salary to pay yourself",
      "Quarterly estimate reviews against year-to-date results",
      "Retirement plan options for owners (SEP IRA, solo 401(k))",
      "Year-end planning before December 31, while there's still time to act"],
     "Quoted up front; often bundled with monthly bookkeeping.",
     [("/tools/s-corp-tax-savings-calculator/", "Is an S corp worth it?"), ("/tools/1099-tax-calculator/", "1099 tax calculator")]),
    ("bookkeeping", "Bookkeeping &amp; Accounting",
     "Transactions, reconciliations, bills and invoices (AP/AR) and a monthly close, so your books are ready to use all year, not just at year-end.",
     ["Monthly categorization to a chart of accounts built for your business",
      "Bank, credit card and loan reconciliations to the statements",
      "Accounts payable and receivable tracking",
      "Books kept in QuickBooks (Online and Desktop), Xero, Sage, Wave and FreshBooks",
      "Monthly P&amp;L and balance sheet with a short note on what changed",
      "Catch-up and cleanup projects for books that are months behind (quoted after we look at a sample of your accounts)"],
     "Monthly bookkeeping <strong>from $300/month</strong> for one bank account, one card and up to 100 transactions a month. Larger books and cleanup projects are quoted up front.",
     [("/bookkeeping-cleanup/", "Request a bookkeeping cleanup quote"), ("/llc-formation/#monthly", "How monthly bookkeeping works"), ("/tools/1099-contractor-tracker/", "1099 contractor tracker")]),
    ("financial-reporting", "Financial Reporting",
     "P&amp;L, balance sheet and cash flow prepared for management use, plus the dashboards that turn them into decisions.",
     ["Monthly or quarterly financial statements for owners and managers",
      "Cash flow view and simple KPI dashboard",
      "Budget vs. actual and prior-period comparisons",
      "Statements prepared for your own use; we don't issue audit, review or compilation reports"],
     "Quoted up front; included in many monthly plans.",
     [("/tools/profit-margin-calculator/", "Profit margin calculator"), ("/tools/break-even-calculator/", "Break-even calculator")]),
    ("fractional-cfo", "Fractional CFO",
     "Forecasting, budgeting, margin analysis and board-ready reporting: financial leadership without an executive salary.",
     ["13-week cash flow and 12-month forecasts",
      "Annual budget and monthly review meetings",
      "Pricing and margin analysis by product, service or client",
      "Lender and investor reporting packages"],
     "Monthly retainer, quoted up front.",
     [("/tools/break-even-calculator/", "Break-even calculator")]),
    ("audit-support", "Audit Support &amp; Controls",
     "Help getting ready for your auditor: the auditor's request lists (PBC), internal-controls assessment and remediation, drawn from Big Four audit experience.",
     ["Prepared-by-client (PBC) schedules and support",
      "Internal-controls walkthroughs and documentation",
      "Remediation plans for deficiencies your auditor raised",
      "We support your audit; we don't perform audits or issue audit opinions"],
     "Project fee, quoted up front.",
     []),
    ("technical-accounting", "Technical Accounting Advisory",
     "US GAAP and IFRS guidance on the hard parts: revenue recognition, leases, financial instruments and consolidations.",
     ["Accounting position memos (ASC 606, ASC 842 and others)",
      "IFRS to US GAAP differences for cross-border businesses",
      "Consolidation and intercompany setup"],
     "Hourly or project fee, quoted up front.",
     []),
    ("business-advisory", "Systems &amp; Business Advisory",
     "Entity formation, QuickBooks setup and cleanup, system selection, and practical advice on the big decisions.",
     ["LLC formation in all 50 states and DC, with EIN and operating agreement template",
      "QuickBooks Online setup, migration and cleanup",
      "Accounting system and app selection",
      "Business plans and financial models for banks"],
     "LLC formation <strong>from $150 plus the state fee</strong>, paid once. Other work quoted up front.",
     [("/llc-formation/", "LLC formation packages")]),
]

OFFERS = [
    ("LLC formation", "From $150", "+ state fee, paid once", "Formation $150, Business Setup $249, Complete Launch $649 with your first month of bookkeeping.", "/llc-formation/", "See packages"),
    ("Monthly bookkeeping", "From $300", "/ month", "One bank, one card, up to 100 transactions a month. Month to month; bigger books quoted up front.", "/llc-formation/#monthly", "How it works"),
    ("Tax preparation", "Quoted", "up front", "Individual and business returns, federal and state. You see the price before we start.", "/book/", "Get a quote"),
]


# Visible FAQ + FAQPage JSON-LD (2026-11-06): short, answer-first replies built only from facts already on this page.
FAQ = [
    ("What services does Merchant Financial Advisory offer?",
     "Eight services from one team: tax preparation and filing, tax planning and strategy, bookkeeping and accounting, financial "
     "reporting, fractional CFO, audit support and controls, technical accounting advisory, and systems and business advisory. "
     "We also form LLCs in all 50 states."),
    ("How much does monthly bookkeeping cost?",
     "From $300/month for one bank account, one card and up to 100 transactions a month, month to month. Larger books and "
     'cleanup projects are quoted up front. <a href="/bookkeeping-cleanup/">Request a cleanup quote</a>.'),
    ("How much does tax preparation cost?",
     "Tax preparation is quoted up front by return type and complexity, so you see the price before we start. "
     '<a href="/book/">Book a 30-minute consultation</a> to get a quote.'),
    ("Which accounting software do you work in?",
     "QuickBooks (Online and Desktop), Xero, Sage, Wave and FreshBooks."),
    ("Do you perform audits?",
     "No. We help you get ready for your auditor with prepared-by-client schedules, internal-controls work and remediation plans, "
     "but we don't perform audits or issue audit, review or compilation reports."),
    ("Where are you based, and who do you work with?",
     "Merchant Financial Advisory is in Princeton, New Jersey and works with individuals and small and mid-sized businesses in "
     'New Jersey, New York and nationwide. See <a href="/princeton-nj/">Princeton, NJ</a> and <a href="/new-york-ny/">New York City</a>.'),
]


def build():
    url = BASE + "/services/"
    title = "Tax, Bookkeeping & CFO Services in NJ and NYC | MFA"
    desc = ("Tax preparation, bookkeeping from $300/month, fractional CFO, audit support and LLC formation from $150. "
            "Princeton, NJ; New York City; clients nationwide.")
    jump = "".join(f'<a href="#{sid}">{name}</a>' for sid, name, *_ in SERVICES)
    offers = "".join(f'''<div class="pkc card{" feat" if i == 1 else ""}"><span class="pk-tag">{esc(n)}</span>
<p class="pk-price"><b>{p}</b><span>{s}</span></p><p class="pk-lead">{t}</p>
<a class="btn {"btn-gold" if i == 1 else "btn-ink"}" href="{u}"{' data-conv="book"' if u == "/book/" else ""}>{b}</a></div>''' for i, (n, p, s, t, u, b) in enumerate(OFFERS))
    rows = []
    for i, (sid, name, lead, items, price, links) in enumerate(SERVICES, 1):
        lis = "".join(f"<li>{ICO}<span>{x}</span></li>" for x in items)
        lk = "".join(f'<a href="{u}">{esc(t)} →</a>' for u, t in links)
        rows.append(f'''<article class="sv card" id="{sid}"><div class="sv-hd"><span class="sv-n">{i:02d}</span><h2>{name}</h2></div>
<p class="sv-lead">{lead}</p><ul class="pk-list">{lis}</ul>
<p class="sv-price">{price}</p>{f'<p class="sv-links">{lk}</p>' if lk else ""}</article>''')
    body = f'''<header class="bhero rhero"><div class="wrap"><span class="eyebrow">Accounting, tax &amp; business solutions</span>
<h1>Accounting, tax and bookkeeping services, <em>built to work together.</em></h1>
<p>Reporting, planning and compliance from one team, so each piece strengthens the others. Flat monthly fees or hourly, always quoted before we start.</p>
<div class="hero-btns"><a class="btn btn-gold" href="/book/" data-conv="book">Book a 30-minute consultation</a><a class="btn btn-line" href="#all">See all services</a></div></div></header>
<main>
<section class="wrap llc-sec" aria-labelledby="of-h"><div class="sec-hd"><span class="eyebrow eb-dark">Start here</span><h2 id="of-h">Three common starting points.</h2></div>
<div class="pk">{offers}</div></section>
<section class="wrap llc-sec" id="all" aria-labelledby="all-h"><div class="sec-hd"><span class="eyebrow eb-dark">All services</span><h2 id="all-h">Eight services, one team.</h2></div>
<nav class="sv-jump" aria-label="Jump to a service">{jump}</nav>
<div class="svs">{"".join(rows)}</div></section>
<section class="wrap llc-sec"><div class="diy card"><div><span class="eyebrow eb-dark">Prefer to do it yourself?</span><h3>Calculators, trackers and guides</h3>
<p>Quarterly estimates, 1099 tax, S corp savings, paycheck, home office and mileage calculators, a 1099 contractor tracker and the 2027 deadline calendar.</p></div>
<a class="btn btn-ink" href="/resources/">Browse resources</a></div></section>
<section class="wrap llc-sec" aria-labelledby="more-h"><div class="sec-hd"><span class="eyebrow eb-dark">Where we work, and more</span><h2 id="more-h">Local and related pages.</h2></div>
<nav class="sv-jump" aria-label="Local and related pages"><a href="/princeton-nj/">Princeton, NJ</a><a href="/bookkeeping/princeton-nj/">Bookkeeping in Princeton</a><a href="/union-city-nj/">Union City, NJ</a><a href="/new-york-ny/">New York City</a><a href="/llc-formation/">LLC formation in all 50 states</a><a href="/bookkeeping-cleanup/">Bookkeeping cleanup quote</a><a href="/year-end-tax-planning/">Year-end tax planning $99</a><a href="/1099-filing/">1099 filing from $20/form</a><a href="/s-corp-election/">S corp switch $299</a><a href="/quarterly-estimated-taxes/">Quarterly estimates $199/yr</a><a href="/llc-annual-report/">LLC annual report $39</a><a href="/late-tax-return/">Late 2025 tax return from $249</a><a href="/international-students/">International students &amp; H-1B</a><a href="/artists/">Artists &amp; creatives</a><a href="/rental-property-taxes/">Landlords &amp; rental property</a><a href="/booth-renters/">Booth renters &amp; beauty pros</a><a href="/rideshare-driver-taxes/">Rideshare &amp; delivery drivers</a><a href="/content-creator-taxes/">Content creators &amp; streamers</a><a href="/travel-nurse-taxes/">Travel nurses</a><a href="/truck-driver-taxes/">Owner-operator truckers</a><a href="/foreign-owned-llc/">Foreign-owned US LLCs</a><a href="/trades-taxes/">Contractors &amp; trades</a><a href="/online-seller-bookkeeping/">Etsy, Shopify &amp; Amazon sellers</a><a href="/saas-founder-books/">SaaS founders</a><a href="/accounting-firm-support/">Accounting firms</a><a href="/shop/">Shop</a><a href="/resources/">Resources</a><a href="/blog/">MFA Insights</a><a href="/authors/zain-merchant/">About Zain Merchant, ACCA</a></nav></section>
<section class="wrap llc-sec faqs" id="faqs" aria-labelledby="faq-h"><h2 id="faq-h">FAQs</h2>{ui_kit.faq_accordion([(esc(q), a) for q, a in FAQ], prefix="sv")}</section>
{cta("Not sure where to start?", "Tell us what's going on in a 30-minute call and we'll suggest the smallest engagement that fixes it, with a price before any work begins.")}
<section class="wrap llc-sec fineprint" aria-label="Fine print"><p class="disclaimer">Merchant Financial Advisory provides accounting, bookkeeping, tax preparation and advisory services. We do not perform audits or issue audit, review or compilation reports, and we are not a law firm. Languages: English, Hindi and Urdu.</p></section>
</main>'''
    ld = seo.graph(url, "Services", desc, {"@type": "OfferCatalog", "@id": url + "#catalog", "name": "MFA services", "url": url,
                                            "itemListElement": [{"@id": f"{url}#{sid}"} for sid, *_ in SERVICES]},
                   *seo.service_nodes(),
                   {"@type": "FAQPage", "@id": url + "#faq", "mainEntity": [
                       {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": ui_kit._plain(a)}} for q, a in FAQ]},
                   kind="CollectionPage", full_org=True,
                   crumb=[("Home", BASE + "/"), ("Services", url)])
    return write("services", page(title, desc, url, body, ld, active="s"))


if __name__ == "__main__":
    print(build())
