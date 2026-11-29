#!/usr/bin/env python3
"""Builds /travel-nurse-taxes/ and /truck-driver-taxes/ (Hub, Zain 2026-11-29 01:06: "yes build the niche pages now").

Rule 25 (Zain 2026-11-16): every niche gets its own page. Same layout as /rideshare-driver-taxes/ (build_rideshare.py).
No new prices: tax returns quoted up front; bookkeeping from $300/month (approved Nov 17). Never the banned F-word, never "CPA",
no street address. Facts checked on CHECKED against SOURCES. Run via tools/build_resources.py (it calls build_all()).
"""
from datetime import date
import re

import lead_box
import seo
import ui_kit
from build_resources import page, write, esc, BASE, cta
from build_rideshare import CSS, ICO, TEL

CHECKED = "2026-11-29"

NURSE = dict(
    slug="travel-nurse-taxes",
    title="Travel Nurse Taxes: Tax Home, Stipends, Multi-State | MFA",
    desc=("Tax returns for travel nurses and travel healthcare workers: tax home, untaxed stipends, the one-year rule, "
          "multi-state returns and agency W-2s."),
    keywords=["travel nurse taxes", "travel nurse tax home", "travel nurse stipends taxable", "travel nurse tax preparer",
              "travel healthcare worker taxes", "travel nurse multi state tax return", "travel nurse one year rule",
              "travel therapist taxes", "travel nurse 1099"],
    eyebrow="Travel nurses & travel healthcare",
    h1="Travel nurse taxes <em>done around your tax home, not guesswork.</em>",
    lede=("Tax home checks, stipends handled the right way, the one-year rule tracked across contracts, and every state you "
          "worked in filed. For travel nurses, travel therapists and allied health travelers across the US. You see the price before we start."),
    faq_btn="Travel nurse tax answers",
    who_lede="If an agency pays you a housing or meal stipend, your tax home decides whether that money is taxed. We start there.",
    who=[("Travel nurses", "RNs and LPNs on 8- to 26-week contracts through a staffing agency, paid a taxable hourly rate plus stipends."),
         ("Travel therapists and allied health", "PTs, OTs, SLPs, radiology and lab techs, and respiratory therapists on travel assignments."),
         ("Nurses who switch states often", "Several contracts a year in different states, with a W-2 from each agency and a return in each state."),
         ("1099 and per diem nurses", "Independent contractors and per diem shifts, where Schedule C, mileage and self-employment tax apply.")],
    services=[("Every tax season", "Travel nurse tax return", "Quoted", "up front, by return",
               "Your Form 1040 with every agency W-2 and every state you worked in, built around your tax home.",
               ["Tax home and one-year rule checked contract by contract", "Stipends reviewed against your W-2s",
                "Resident and nonresident state returns filed", "Schedule C added if you also work 1099"],
               "/book/", "Get a quote", True),
              ("Before your next contract", "Tax home review", "Planned", "with you",
               "A check of your tax home before you sign, so a stipend doesn't turn into a surprise tax bill.",
               ["Where your tax home is and what keeps it", "Duplicate-expense records to keep",
                "Contract lengths and the one-year rule"],
               "/book/", "Book a call", False),
              ("All year", "Bookkeeping for 1099 travelers", "From $300", "/ month",
               "For nurses who contract directly: income by facility, expenses and travel logged every month.",
               ["Income tracked by contract", "Travel, licensing and CEU costs logged", "Quarterly estimates planned",
                "Year-end package ready for your return"],
               "/services/#bookkeeping", "How bookkeeping works", False)],
    steps=[("Book a call", 'Pick a time on our <a href="/book/" data-conv="book">booking page</a> or call ' + TEL +
            ". Tell us where you live between contracts and which states you worked in this year."),
           ("Get your price", "You get a written quote before any work starts. Nothing is charged until you agree to it."),
           ("We prepare and file", "We check your tax home, match every agency W-2, prepare each state return and walk you through it before we e-file.")],
    cmp_h="Tax home or no tax home: what changes for a travel nurse?",
    cmp_p="Your tax home is your regular main place of work, or, without one, the home you regularly live in and keep paying for.",
    cmp_cols=("You have a tax home", "No tax home (itinerant)"),
    cmp_rows=[("Housing and meal stipends", "Generally not taxed when paid under the agency's accountable plan and you're away from your tax home",
               "Taxable as wages: you are never treated as traveling away from home"),
              ("Where your tax home is", "Your regular main place of business, or the home you regularly live in and pay for",
               "Wherever you happen to be working"),
              ("Assignments over one year", "A job expected to last more than a year in one place isn't temporary, so stipends there become taxable",
               "Not relevant: stipends are already taxable"),
              ("What to keep", "Lease or mortgage and bills for your home, proof you return there, contract dates",
               "Pay stubs and W-2s; ask before your next contract how to set up a tax home")],
    tools='Run your numbers: <a href="/tools/paycheck-tax-calculator/">paycheck tax calculator</a> · <a href="/tools/quarterly-estimated-tax-calculator/">quarterly estimated tax calculator</a> · <a href="/blog/travel-nurse-taxes-tax-home-stipends-2026/">travel nurse taxes guide</a>',
    lead=("Travel nurse taxes", "page-travel-nurse", "Get your travel nurse tax price.",
          "Tell us how many contracts and states you had this year and where you live between assignments, and we'll email a fixed quote within one business day.",
          [("tax-return", "Tax return (W-2 + states)"), ("tax-home", "Tax home review"), ("bookkeeping", "1099 bookkeeping"), ("question", "A quick question first")],
          ["Agency W-2s and stipends matched", "Every state you worked in filed", "Price confirmed before any work starts"],
          "For example: 3 contracts this year in TX, AZ and CA, home in NJ, housing stipends on every contract"),
    faq_h="Travel nurse tax questions",
    faq=[("What is a tax home for a travel nurse?",
          "Your tax home is your regular or main place of business. If you don't have one, it can be the place you regularly live, "
          "if you keep that home, pay for it while you're away and return to it. If you have neither, the IRS treats you as itinerant "
          "and your tax home is wherever you work."),
         ("Are travel nurse stipends taxable?",
          "Housing and meal stipends are generally not taxed when the agency pays them under an accountable plan and you are working away "
          "from your tax home. If you have no tax home, they count as taxable wages, because you are never considered away from home."),
         ("What is the one-year rule for travel nurses?",
          "An assignment is temporary only if it is realistically expected to last, and does last, one year or less. If a job in one "
          "location is expected to run longer than a year, it is no longer temporary and that location becomes your tax home, so stipends "
          "for it are taxable. If a short contract is extended past a year, it stops being temporary when the expectation changes."),
         ("Can a W-2 travel nurse deduct travel expenses?",
          "Not on the federal return. Unreimbursed employee business expenses, including travel, are no longer deductible for W-2 employees. "
          "That's why the stipend and your tax home matter so much. Nurses paid on a 1099 can deduct business travel on Schedule C."),
         ("Do travel nurses file a tax return in every state they work in?",
          "Usually yes, in each state with an income tax where you earned wages, plus your home state. Your home state generally gives a "
          "credit for tax paid to the other states, so the same income isn't fully taxed twice."),
         ("Do travel nurses need to pay quarterly estimated taxes?",
          'W-2 travel nurses usually have tax withheld, but withholding on a low taxable hourly rate can fall short. 1099 travelers pay '
          'estimates for 2026 income by January 15, 2027 for the last quarter. See <a href="/quarterly-estimated-taxes/">quarterly estimated taxes</a>.'),
         ("Do you work with travel nurses outside New Jersey?",
          "Yes. We prepare federal returns for every state and state returns for every state except Connecticut, Maryland and Oregon.")],
    sources=[("IRS: Publication 463, Travel, Gift, and Car Expenses (tax home, itinerant, temporary assignments)", "https://www.irs.gov/publications/p463"),
             ("IRS: Topic 511, Business travel expenses", "https://www.irs.gov/taxtopics/tc511"),
             ("IRS: Publication 15 (Circular E), accountable plans", "https://www.irs.gov/publications/p15"),
             ("IRS: Estimated taxes", "https://www.irs.gov/businesses/small-businesses-self-employed/estimated-taxes")],
    cta=("Between contracts? Let's get your taxes right.",
         "Book a 30-minute call or phone " + TEL + ". Tell us where you live and where you worked this year, and we'll quote your return before any work starts."),
    service=("Tax returns for travel nurses and travel healthcare workers",
             "Tax preparation for travel nurses and travel healthcare workers (tax home review, stipends, multi-state returns)",
             "Travel nurses, travel therapists and allied health travelers"),
    crumb="Travel nurse taxes",
    ad_kw=["travel nurse taxes", "travel nurse tax home", "travel nurse stipends", "multi state tax return nurse"],
)

TRUCK = dict(
    slug="truck-driver-taxes",
    title="Owner-Operator Truck Driver Taxes: Per Diem, 2290 | MFA",
    desc=("Tax returns and bookkeeping for owner-operator truck drivers: the $80 per diem, 80% meal deduction, Form 2290, "
          "truck depreciation and quarterly taxes."),
    keywords=["truck driver taxes", "owner operator taxes", "trucker per diem 2026", "form 2290 filing", "truck driver tax preparer",
              "owner operator bookkeeping", "trucker tax deductions", "heavy vehicle use tax", "truck driver quarterly taxes"],
    eyebrow="Owner-operator truck drivers",
    h1="Owner-operator truck driver taxes <em>with per diem, 2290 and quarterly taxes handled.</em>",
    lede=("Schedule C returns, the trucker per diem worked out from your logs, Form 2290 on time, truck depreciation planned and "
          "quarterly taxes set, for owner-operators and small fleets across the US. You see the price before we start."),
    faq_btn="Trucker tax answers",
    who_lede="If you own or lease your truck and run under your own authority or leased onto a carrier, you're running a business. We start there.",
    who=[("Owner-operators", "Drivers who own or lease their truck and haul under their own authority or leased onto a carrier."),
         ("New authorities", "Drivers who just got their own MC/DOT number and need books, estimates and a first Schedule C set up right."),
         ("Small fleets", "One to a few trucks with hired drivers, where payroll or 1099s, 2290s and depreciation all meet."),
         ("Company drivers going solo", "W-2 drivers planning the switch who want the tax picture before buying a truck.")],
    services=[("Every tax season", "Owner-operator tax return", "Quoted", "up front, by return",
               "Your Form 1040 with Schedule C and Schedule SE, or your LLC or S corp return, with every trucking deduction checked.",
               ["Per diem days counted from your logs", "Fuel, repairs, insurance, tolls and permits",
                "Truck depreciation planned", "Self-employment tax worked out"],
               "/book/", "Get a quote", True),
              ("All year", "Bookkeeping for truckers", "From $300", "/ month",
               "Monthly books by load, so you know your real cost per mile before tax time.",
               ["Settlements and fuel cards reconciled", "Receipts and per diem days logged",
                "Year-end package ready for your return", "Profit per mile reported"],
               "/services/#bookkeeping", "How bookkeeping works", False),
              ("Every July", "Form 2290 and estimates", "Planned", "with you",
               "Heavy Highway Vehicle Use Tax filed on time and quarterly estimates set so April isn't a shock.",
               ["Form 2290 for trucks 55,000 lbs and up", "Schedule 1 proof for your registration",
                "Quarterly payment amounts and reminders"],
               "/quarterly-estimated-taxes/", "See quarterly estimates", False)],
    steps=[("Book a call", 'Pick a time on our <a href="/book/" data-conv="book">booking page</a> or call ' + TEL +
            ". Tell us whether you run your own authority, how many trucks you have and how you keep your logs."),
           ("Get your price", "You get a written quote before any work starts. Nothing is charged until you agree to it."),
           ("We prepare and file", "We count your per diem days, set up depreciation, prepare your return and walk you through it before we e-file.")],
    cmp_h="Trucker per diem: what an owner-operator can deduct for meals",
    cmp_p="Drivers under Department of Transportation hours-of-service rules can use the special transportation-industry rate.",
    cmp_cols=("Special trucker rate", "Actual meal costs"),
    cmp_rows=[("Amount", "$80 a full day in the continental US, $86 outside it (rates from Oct 1, 2026; unchanged from the year before)",
               "What you actually spent, with every receipt"),
              ("Share you can deduct", "80% for drivers under DOT hours-of-service limits", "80% for drivers under DOT hours-of-service limits"),
              ("Partial days", "Prorated for the days you leave and return", "Actual costs"),
              ("Records", "Logs showing the days and places you were away overnight", "Logs plus every receipt"),
              ("Often better for", "Most long-haul owner-operators", "Drivers who spend well above the daily rate")],
    tools='Run your numbers: <a href="/tools/quarterly-estimated-tax-calculator/">quarterly estimated tax calculator</a> · <a href="/tools/1099-tax-calculator/">self-employed tax calculator</a> · <a href="/blog/section-179-bonus-depreciation-2026/">Section 179 and bonus depreciation for your truck</a>',
    lead=("Owner-operator truck driver taxes", "page-trucker", "Get your trucker tax price.",
          "Tell us whether you run your own authority, how many trucks you have and how you track per diem, and we'll email a fixed quote within one business day.",
          [("tax-return", "Tax return (Schedule C)"), ("2290", "Form 2290"), ("bookkeeping", "Monthly bookkeeping"), ("question", "A quick question first")],
          ["Per diem, fuel and depreciation handled together", "Form 2290 on time", "Price confirmed before any work starts"],
          "For example: owner-operator leased onto a carrier, one truck bought in 2026, about 120,000 miles"),
    faq_h="Owner-operator truck driver tax questions",
    faq=[("What is the 2026 per diem rate for truck drivers?",
          "For travel on or after October 1, 2026, the special meals and incidental expenses rate for the transportation industry is $80 a "
          "day in the continental US and $86 a day outside it, the same as the year before. You can use it instead of tracking actual meal costs."),
         ("How much of the trucker per diem can I deduct?",
          "Drivers subject to the Department of Transportation hours-of-service limits deduct 80% of meal costs, including the per diem "
          "rate, instead of the usual 50%. Partial days when you leave and return are prorated."),
         ("Who has to file Form 2290?",
          "Owners of highway vehicles with a taxable gross weight of 55,000 pounds or more that run on public highways. The tax period runs "
          "July 1, 2026 to June 30, 2027. For a truck first used in July, Form 2290 is due by August 31, 2026; a truck put on the road later "
          "in the period owes a prorated tax. Reporting 25 or more vehicles must be e-filed."),
         ("Can owner-operators write off a truck in the year they buy it?",
          "Often, yes. Section 179 and bonus depreciation can let you deduct much or all of a truck's cost in the year it is placed in "
          "service, though spreading it out is sometimes better. We work out which fits your income before you file."),
         ("Do owner-operators pay self-employment tax?",
          "Yes. On top of income tax you pay 15.3% self-employment tax (Social Security and Medicare) on your net profit once it reaches $400. "
          "Half of it is deductible when you work out your income tax."),
         ("Do truck drivers need to pay quarterly estimated taxes?",
          'Owner-operators usually do, because nobody withholds tax from settlements. Estimates for 2026 income are due April 15, June 15 '
          'and September 15, 2026 and January 15, 2027. See <a href="/quarterly-estimated-taxes/">quarterly estimated taxes</a>.'),
         ("Do you work with truckers outside New Jersey?",
          "Yes. We prepare federal returns for every state and state returns for every state except Connecticut, Maryland and Oregon.")],
    sources=[("IRS: Notice 2026-60, special per diem rates (transportation industry M&IE)", "https://www.irs.gov/pub/irs-drop/n-26-60.pdf"),
             ("IRS: Publication 463, Travel, Gift, and Car Expenses (80% limit for DOT hours of service)", "https://www.irs.gov/publications/p463"),
             ("IRS: Heavy highway vehicle owners, know the Form 2290 filing deadlines", "https://www.irs.gov/newsroom/heavy-highway-vehicle-owners-know-the-form-2290-filing-deadlines"),
             ("IRS: Trucking tax center", "https://www.irs.gov/businesses/small-businesses-self-employed/trucking-tax-center"),
             ("IRS: Topic 554, Self-employment tax", "https://www.irs.gov/taxtopics/tc554"),
             ("IRS: Estimated taxes", "https://www.irs.gov/businesses/small-businesses-self-employed/estimated-taxes")],
    cta=("Running your own truck? Let's get your taxes right.",
         "Book a 30-minute call or phone " + TEL + ". Tell us how you run and how you log your days, and we'll quote your return before any work starts."),
    service=("Taxes and bookkeeping for owner-operator truck drivers",
             "Tax preparation and bookkeeping for owner-operator truck drivers (Schedule C, per diem, Form 2290, depreciation, estimated taxes)",
             "Owner-operator truck drivers and small trucking fleets"),
    crumb="Truck driver taxes",
    ad_kw=["owner operator taxes", "truck driver taxes", "trucker per diem", "form 2290"],
)


def service_node(c):
    url = BASE + "/" + c["slug"] + "/"
    name, stype, aud = c["service"]
    o = seo._offer
    return {"@type": "Service", "@id": url + "#service", "name": name, "url": url, "serviceType": stype,
            "description": c["desc"], "provider": {"@id": seo.ORG_ID}, "areaServed": {"@type": "Country", "name": "United States"},
            "audience": {"@type": "Audience", "audienceType": aud},
            "offers": [o(c["services"][0][1], None, "Quoted up front by return type.", url=url + "#services"),
                       o("Bookkeeping", 300, "Monthly bookkeeping from $300/month.", url=BASE + "/services/#bookkeeping")]}


def build_one(c):
    url = BASE + "/" + c["slug"] + "/"
    nice = date.fromisoformat(CHECKED).strftime("%B %-d, %Y")
    who = "".join(f'<div class="card"><h3>{esc(a)}</h3><p>{esc(b)}</p></div>' for a, b in c["who"])
    cards = []
    for tag, name, price, note, lead, items, href, btn, feat in c["services"]:
        lis = "".join(f"<li>{ICO}<span>{esc(x)}</span></li>" for x in items)
        conv = ' data-conv="book"' if href == "/book/" else ""
        cards.append(f'''<div class="pkc card{" feat" if feat else ""}"><span class="pk-tag">{esc(tag)}</span><h3>{esc(name)}</h3>
<p class="pk-price"><b>{esc(price)}</b><span>{esc(note)}</span></p><p class="pk-lead">{esc(lead)}</p><ul class="pk-list">{lis}</ul>
<a class="btn {"btn-gold" if feat else "btn-ink"}" href="{href}"{conv}>{esc(btn)}</a></div>''')
    steps = "".join(f'<div class="step"><h3>{esc(h)}</h3><p>{p}</p></div>' for h, p in c["steps"])
    pre = c["slug"][:2]
    faq = ui_kit.faq_accordion([(esc(q), a) for q, a in c["faq"]], prefix=pre)
    src = "".join(f'<li><a href="{esc(u)}" target="_blank" rel="noopener">{esc(t)}</a></li>' for t, u in c["sources"])
    rows = "".join(f'<tr><th scope="row">{esc(a)}</th><td>{esc(b)}</td><td>{esc(d)}</td></tr>' for a, b, d in c["cmp_rows"])
    lb = c["lead"]
    body = f'''{CSS}<header class="bhero rhero"><div class="wrap"><span class="eyebrow">{esc(c["eyebrow"])}</span>
<h1>{c["h1"]}</h1>
<p>{esc(c["lede"])}</p>
<div class="hero-btns"><a class="btn btn-gold" href="/book/" data-conv="book">Book a 30-minute call</a><a class="btn btn-line" href="#faqs">{esc(c["faq_btn"])}</a></div></div></header>
<main>
<section class="wrap llc-sec" aria-labelledby="who-h"><div class="sec-hd"><span class="eyebrow eb-dark">Who it's for</span><h2 id="who-h">Who we help.</h2>
<p>{esc(c["who_lede"])}</p></div>
<div class="br-who">{who}</div></section>
<section class="wrap llc-sec" id="services" aria-labelledby="sv-h"><div class="sec-hd"><span class="eyebrow eb-dark">Services</span><h2 id="sv-h">Tax and bookkeeping services.</h2>
<p>Pick one or combine them. Tax returns are quoted up front once we know your situation.</p></div>
<div class="pk br-pk">{"".join(cards)}</div></section>
<section class="wrap llc-sec" aria-labelledby="how-h"><div class="sec-hd"><span class="eyebrow eb-dark">How it works</span><h2 id="how-h">How it works with us.</h2></div>
<div class="br-steps">{steps}</div>
<p class="br-cred">Your return is prepared by Zain Merchant and his team of tax and accounting experts. Zain: ACCA · Big Four (ex-PwC) · PTIN/EFIN tax preparer.</p></section>
<section class="wrap llc-sec" id="compare" aria-labelledby="cmp-h"><div class="sec-hd"><span class="eyebrow eb-dark">Compare</span><h2 id="cmp-h">{esc(c["cmp_h"])}</h2>
<p>{esc(c["cmp_p"])}</p></div>
<div class="cmp-tw"><table class="tbl br-cmp"><thead><tr><th></th><th>{esc(c["cmp_cols"][0])}</th><th>{esc(c["cmp_cols"][1])}</th></tr></thead><tbody>
{rows}
</tbody></table></div>
<p class="br-note">{c["tools"]}</p></section>
{lead_box.lead_box(lb[0], lb[1], lb[2], lb[3], lb[4], lb[5], example=lb[6])}
<section class="wrap llc-sec faqs" id="faqs" aria-labelledby="faq-h"><div class="sec-hd"><span class="eyebrow eb-dark">Questions</span><h2 id="faq-h">{esc(c["faq_h"])}</h2></div>{faq}</section>
<section class="wrap llc-sec" aria-labelledby="src-h"><div class="sec-hd"><span class="eyebrow eb-dark">Sources</span><h2 id="src-h">Checked against the IRS.</h2></div>
<div class="br-src"><div class="sources"><ul>{src}</ul><p class="factline">Facts checked against the pages above on {nice}.</p></div></div></section>
{cta(c["cta"][0], c["cta"][1])}
{ui_kit.fineprint("General information, not tax advice for your situation. State returns are not available for Connecticut, Maryland or Oregon. "
                  "Reading this page or booking a call doesn't create a client relationship.")}
</main>'''
    faq_ld = {"@type": "FAQPage", "@id": url + "#faq", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", "", a)}}
        for q, a in c["faq"]]}
    ld = seo.graph(url, c["service"][0], c["desc"], service_node(c), faq_ld,
                   crumb=[("Home", BASE + "/"), ("Services", BASE + "/services/"), (c["crumb"], url)],
                   extra={"mainEntity": {"@id": url + "#service"}})
    return write(c["slug"], page(c["title"], c["desc"], url, body, ld, active="s", keywords=c["keywords"]))


def build_all():
    return [build_one(NURSE), build_one(TRUCK)]


if __name__ == "__main__":
    print(build_all())
