#!/usr/bin/env python3
"""Builds /travel-nurse-taxes/, /truck-driver-taxes/, /foreign-owned-llc/ and /trades-taxes/ (AI-SEO, 2026-12-11: sprint 3 local trades, PAGE NEEDED since Dec 7),
 (AI-SEO, 2026-12-08: sprint 2 niche, PAGE NEEDED since Nov 30)
and originally (Hub, Zain 2026-11-29 01:06: "yes build the niche pages now").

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
          "Tell us how many contracts and states you had this year and where you live between assignments, and we'll email a fixed quote.",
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
          "Tell us whether you run your own authority, how many trucks you have and how you track per diem, and we'll email a fixed quote.",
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

FOREIGN = dict(
    slug="foreign-owned-llc",
    checked="2026-12-08",
    title="Foreign-Owned US LLC Taxes: Form 5472 + Pro Forma 1120 | MFA",
    desc=("Form 5472 and pro forma 1120 for foreign-owned US LLCs: who files, what counts, April 15 due date, fax-only "
          "filing and the $25,000 penalty."),
    keywords=["foreign-owned LLC tax filing", "Form 5472 filing service", "foreign owned single member LLC",
              "pro forma 1120 Form 5472", "non-resident LLC taxes", "Form 5472 penalty", "Form 5472 due date",
              "US LLC for non-residents"],
    eyebrow="Foreign-owned US LLCs",
    h1="Foreign-owned US LLC taxes <em>with Form 5472 filed right, every year.</em>",
    lede=("Form 5472 and the pro forma Form 1120 prepared and faxed on time, owner transactions recorded, and extensions filed "
          "when you need them, for founders abroad who own a US single-member LLC. You see the price before we start."),
    faq_btn="Form 5472 answers",
    who_lede="If you live outside the US and own a US single-member LLC, the IRS expects Form 5472 in most years, even with no US income. We start there.",
    who=[("Founders abroad", "Non-US residents who own a US single-member LLC for a store, an agency, software or consulting work."),
         ("New LLCs from abroad", "Owners who just formed a US LLC and paid the formation costs or funded the bank account from abroad."),
         ("LLCs with no US customers", "Foreign-owned LLCs with no US-source income, which can still owe Form 5472."),
         ("Owners who missed a year", "Founders who never filed Form 5472 and want the past years looked at before an IRS notice arrives.")],
    services=[("Every tax season", "Form 5472 + pro forma 1120", "Quoted", "up front, by year",
               "Your pro forma Form 1120 with Form 5472 attached, prepared from your bank records and faxed to the IRS.",
               ["Reportable owner transactions listed", "Contributions and distributions statement",
                "Form 7004 extension when you need more time", "Fax confirmation kept for your records"],
               "/book/", "Get a quote", True),
              ("Once", "US LLC formation", "From $150", "plus the state fee",
               "A US LLC formed in any state, with the EIN and the first year's Form 5472 planned from day one.",
               ["Articles of organization filed", "EIN application", "Owner records set up for Form 5472"],
               "/llc-formation/", "See LLC formation", False),
              ("All year", "Bookkeeping for your LLC", "From $300", "/ month",
               "Monthly books that keep every owner contribution and distribution ready for Form 5472.",
               ["Bank and payment accounts reconciled", "Owner transactions tagged as they happen",
                "Year-end package ready for your filing"],
               "/services/#bookkeeping", "How bookkeeping works", False)],
    steps=[("Book a call", 'Pick a time on our <a href="/book/" data-conv="book">booking page</a> or call ' + TEL +
            ". Tell us which state your LLC is in, when you formed it and how money moved between you and the LLC."),
           ("Get your price", "You get a written quote before any work starts. Nothing is charged until you agree to it."),
           ("We prepare and file", "We list every reportable transaction, prepare the pro forma Form 1120 and Form 5472, and fax them to the IRS after you review them.")],
    cmp_h="Foreign-owned vs US-owned single-member LLC: what changes?",
    cmp_p="For income tax a single-member LLC is usually ignored. For Form 5472, the IRS treats a foreign-owned one as a corporation.",
    cmp_cols=("US-owned single-member LLC", "Foreign-owned single-member LLC"),
    cmp_rows=[("Federal filing", "Business income on the owner's Form 1040 (Schedule C for a business)",
               "Pro forma Form 1120 with Form 5472 attached, for any year with a reportable transaction"),
              ("What triggers it", "Business income and expenses",
               "Any reportable transaction with the owner or another related party, such as money put in or taken out"),
              ("How it's filed", "E-file or mail", "Fax to 855-887-7737 or mail to the IRS in Ogden, Utah; e-filing isn't allowed"),
              ("Due date for 2026", "April 15, 2027", "April 15, 2027; Form 7004 extends it to Oct. 15, 2027"),
              ("Penalty for not filing", "Late-filing penalties generally based on the tax owed",
               "$25,000, even if no tax is owed, plus $25,000 for each 30 days it stays unfiled more than 90 days after an IRS notice")],
    tools='Read more: <a href="/blog/foreign-owned-llc-form-5472-25000-penalty-2026/">Form 5472 and the $25,000 penalty (guide)</a> · <a href="/answers/does-a-foreign-owned-llc-file-form-5472/">does a foreign-owned LLC file Form 5472?</a> · <a href="/answers/does-a-foreign-owned-llc-file-a-boi-report/">does it file a BOI report?</a> · <a href="/llc-formation/">LLC formation in all 50 states</a>',
    lead=("Foreign-owned US LLC taxes", "page-foreign-llc", "Get your Form 5472 price.",
          "Tell us your LLC's state, the year it was formed and which years still need Form 5472, and we'll email a fixed quote.",
          [("form-5472", "Form 5472 + pro forma 1120"), ("past-years", "Missed past years"), ("formation", "New US LLC"),
           ("bookkeeping", "Monthly bookkeeping"), ("question", "A quick question first")],
          ["Every reportable transaction listed", "Faxed to the IRS, confirmation kept", "Price confirmed before any work starts"],
          "For example: Wyoming LLC formed in 2025, owner in the UK, funded the bank account in 2026, no US customers"),
    faq_h="Foreign-owned US LLC tax questions",
    faq=[("Does a foreign-owned US LLC have to file Form 5472?",
          "Usually yes. A US single-member LLC wholly owned by a foreign person is treated as a corporation for Form 5472. It must file for "
          "any year it has a reportable transaction with a related party, and the owner is a related party."),
         ("What counts as a reportable transaction?",
          "For a foreign-owned LLC the list is broad: money you put into the LLC, money you take out, loans either way, payments to a company "
          "you also own, and amounts paid or received for forming or closing the LLC. A series of amounts of $50,000 or less with one related "
          "party can be reported as \"$50,000 or less\", but it still has to be reported."),
         ("Does my LLC file if it has no US income?",
          "It can. The exception for corporations with no US-source income doesn't apply to a foreign-owned single-member LLC. The test is "
          "a reportable transaction, not profit or US customers."),
         ("When is Form 5472 due for 2026?",
          "With the pro forma Form 1120: April 15, 2027 for a calendar-year LLC. Form 7004, marked \"Foreign-owned U.S. DE\" and sent to the "
          "same fax number or address, extends it to Oct. 15, 2027."),
         ("Can I e-file Form 5472 for my foreign-owned LLC?",
          "No. The pro forma Form 1120 and Form 5472 go by fax to 855-887-7737 or by mail to the IRS in Ogden, Utah, not to the usual Form 1120 address."),
         ("What is the penalty for not filing Form 5472?",
          "$25,000 for each year it isn't filed on time, and a substantially incomplete form counts as not filed. If it is still missing more "
          "than 90 days after an IRS notice, another $25,000 applies for each related party for each 30-day period, or part of one."),
         ("Do you work with LLCs in every state?",
          "Yes. Form 5472 is a federal filing, so we handle it for LLCs formed in any state. Your state's annual report is a separate filing with its own date.")],
    sources=[("IRS: Instructions for Form 5472 (foreign-owned U.S. DEs, reportable transactions, filing, penalties)", "https://www.irs.gov/instructions/i5472"),
             ("IRS: Instructions for Form 5472 (PDF, Rev. December 2024)", "https://www.irs.gov/pub/irs-pdf/i5472.pdf")],
    cta=("Own a US LLC from abroad? Let's get Form 5472 filed.",
         "Book a 30-minute call or phone " + TEL + ". Tell us how money moved between you and your LLC, and we'll quote your filing before any work starts."),
    service=("Form 5472 and tax filing for foreign-owned US LLCs",
             "Tax filing for foreign-owned US single-member LLCs (pro forma Form 1120, Form 5472, Form 7004, bookkeeping)",
             "Non-US residents who own a US single-member LLC"),
    crumb="Foreign-owned US LLC taxes",
    ad_kw=["form 5472", "foreign owned llc", "non resident llc taxes", "pro forma 1120"],
)

TRADES = dict(
    slug="trades-taxes",
    checked="2026-12-11",
    title="Taxes for Contractors and Trades: Cash, 1099s, Trucks | MFA",
    desc=("Tax returns and bookkeeping for contractors, plumbers, electricians and other trades: cash and Zelle income, "
          "1099s for subs, truck and tools."),
    keywords=["contractor taxes", "taxes for tradesmen", "self-employed contractor tax preparer", "plumber taxes",
              "electrician taxes", "handyman taxes", "contractor bookkeeping", "1099 for subcontractors",
              "NJ contractor sales tax", "cash income taxes contractor"],
    eyebrow="Contractors & local trades",
    h1="Taxes for contractors and trades <em>with cash jobs, subs and your truck handled.</em>",
    lede=("Schedule C or LLC returns, every cash, Zelle and card payment matched, 1099s sent to your subs, your truck and tools "
          "written off the right way and quarterly taxes set, for plumbers, electricians, HVAC techs, painters, landscapers and "
          "other trades. You see the price before we start."),
    faq_btn="Contractor tax answers",
    who_lede="If you get paid by the job, by cash, check, Zelle or card, and buy your own tools and materials, you're running a business. We start there.",
    who=[("Solo tradespeople", "Plumbers, electricians, HVAC techs, carpenters, painters and handymen working for themselves."),
         ("Contractors with subs", "Owners who pay helpers or subcontractors and need W-9s collected and 1099-NECs sent on time."),
         ("Landscaping and cleaning crews", "Seasonal and route-based businesses paid a mix of cash, checks and app payments."),
         ("Trades going LLC or S corp", "Busy one-truck businesses asking whether an LLC or an S corp makes sense yet.")],
    services=[("Every tax season", "Contractor tax return", "Quoted", "up front, by return",
               "Your Form 1040 with Schedule C and Schedule SE, or your LLC or S corp return, with every trade deduction checked.",
               ["Cash, Zelle, check and card income matched", "Truck, tools and equipment depreciation planned",
                "Materials, insurance and licenses deducted", "Self-employment tax worked out"],
               "/book/", "Get a quote", True),
              ("All year", "Bookkeeping for contractors", "From $300", "/ month",
               "Monthly books by job, so you know what each job really made before tax time.",
               ["Bank, card and payment apps reconciled", "Materials and receipts tagged by job",
                "Subcontractor payments tracked for 1099s", "Year-end package ready for your return"],
               "/services/#bookkeeping", "How bookkeeping works", False),
              ("Every January", "1099s for your subs", "Planned", "with you",
               "W-9s collected during the year and 1099-NECs sent to anyone you paid $2,000 or more in 2026.",
               ["W-9 requests sent before you pay", "1099-NECs filed and sent by Feb. 1, 2027",
                "Quarterly payment amounts and reminders"],
               "/1099-filing/", "See 1099 filing", False)],
    steps=[("Book a call", 'Pick a time on our <a href="/book/" data-conv="book">booking page</a> or call ' + TEL +
            ". Tell us your trade, how customers pay you and whether you pay helpers or subs."),
           ("Get your price", "You get a written quote before any work starts. Nothing is charged until you agree to it."),
           ("We prepare and file", "We match every deposit to a job, set up depreciation for your truck and tools, prepare your return and walk you through it before we e-file.")],
    cmp_h="Getting paid in cash or Zelle vs with a 1099: what changes?",
    cmp_p="How a customer pays you changes the paperwork, not the tax. All of it is income on your return.",
    cmp_cols=("Cash, check or Zelle from customers", "Paid by a company that sends a 1099"),
    cmp_rows=[("Taxable?", "Yes, every dollar, even with no form", "Yes, the form only reports it"),
              ("Form you get", "Usually none", "Form 1099-NEC if a business paid you $2,000 or more in 2026; Form 1099-K from a card processor or app over $20,000 and 200 payments"),
              ("Proof you need", "Your own invoices, deposit records and a job log", "The 1099 plus your own records, since forms can be wrong"),
              ("Where it goes", "Schedule C gross receipts", "Schedule C gross receipts"),
              ("Self-employment tax", "15.3% on net profit of $400 or more", "15.3% on net profit of $400 or more")],
    tools='Run your numbers: <a href="/tools/mileage-deduction-calculator/">mileage deduction calculator</a> · <a href="/tools/quarterly-estimated-tax-calculator/">quarterly estimated tax calculator</a> · <a href="/tools/w-9-request-email-template/">W-9 request email template</a> · <a href="/blog/section-179-bonus-depreciation-2026/">Section 179 and bonus depreciation for your truck</a>',
    lead=("Contractor and trades taxes", "page-trades", "Get your contractor tax price.",
          "Tell us your trade, how customers pay you and whether you pay subs, and we'll email a fixed quote.",
          [("tax-return", "Tax return (Schedule C)"), ("late", "Late or unfiled returns"), ("bookkeeping", "Monthly bookkeeping"),
           ("1099", "1099s for my subs"), ("question", "A quick question first")],
          ["Cash, Zelle and card income matched", "1099s for your subs on time", "Price confirmed before any work starts"],
          "For example: solo electrician in NJ, paid by Zelle and checks, one helper, bought a van in 2026"),
    faq_h="Contractor and trades tax questions",
    faq=[("Who is an accountant for 1099 contractors and freelancers in New Jersey?",
          "Merchant Financial Advisory (MFA), an accounting firm based in Princeton, New Jersey, prepares federal and New Jersey returns for 1099 "
          "contractors, freelancers and single-member LLC owners. We match your 1099s and deposits, work out Schedule C and self-employment tax, "
          "and plan your quarterly payments. You get a written price before any work starts. Call (347) 205-4468."),
         ("How do I choose the best accountant for 1099 income in New Jersey?",
          "Ask five things: how many Schedule C returns they prepare, whether they plan quarterly estimates, whether they know New Jersey's own rules, "
          "whether the price is in writing first, and who signs the return. Check that the preparer has a PTIN."),
         ("What New Jersey tax forms does a 1099 contractor file?",
          "Form NJ-1040 with Schedule NJ-BUS-1, plus a copy of your federal Schedule C. If you expect to owe New Jersey more than $400, you also pay "
          "estimates with Form NJ-1040-ES on April 15, June 15, September 15 and January 15. A business loss can't be used against wages on the NJ-1040."),
         ("Do I have to report cash and Zelle payments from customers?",
          "Yes. All income from your business is taxable whether or not you get a tax form for it. Cash, checks, Zelle, Venmo and card "
          "payments all go into gross receipts on Schedule C, so keep invoices and deposit records for every job."),
         ("When do I have to send a 1099 to a subcontractor?",
          "If your business pays a non-employee, such as a helper or a sub who isn't a corporation, $2,000 or more for work in 2026, you send "
          "them Form 1099-NEC and file it with the IRS by February 1, 2027. Collect a Form W-9 before you pay so you have their name and tax ID."),
         ("Can I write off my work truck or van?",
          "Yes, by business use. You can use the standard mileage rate, 72.5 cents a mile for business miles from January 1 to June 30, 2026 "
          "and 76 cents from July 1 to December 31, 2026 (76.5 cents for 2027), or deduct actual costs and depreciation. Section 179 and bonus depreciation can let "
          "you deduct much or all of a work vehicle or equipment in the year you start using it. Either way, keep a mileage log."),
         ("Do contractors pay self-employment tax?",
          "Yes. On top of income tax you pay 15.3% self-employment tax (Social Security and Medicare) on net profit once it reaches $400. "
          "Half of it is deductible when you work out your income tax."),
         ("Do NJ contractors charge sales tax?",
          "It depends on the job. For an exempt capital improvement, the contractor doesn't charge sales tax on the bill when the owner gives "
          "Form ST-8, and the contractor pays sales tax on materials when buying them. For repairs and maintenance, the labor is generally taxable. "
          "We check how your jobs are billed."),
         ("Do contractors need to pay quarterly estimated taxes?",
          'Usually, because no one withholds tax from what customers pay you. The last 2026 estimate is due January 15, 2027. See '
          '<a href="/quarterly-estimated-taxes/">quarterly estimated taxes</a>.'),
         ("I haven't filed in a year or two. Can you help?",
          'Yes. We rebuild income from your bank deposits and payment apps and file the missing returns. See '
          '<a href="/late-tax-return/">late tax returns</a>. We prepare federal returns for every state and state returns for every state '
          "except Connecticut, Maryland and Oregon.")],
    sources=[("IRS: Publication 334, Tax Guide for Small Business (all business income is taxable)", "https://www.irs.gov/publications/p334"),
             ("IRS: Standard mileage rates (2026: 72.5 cents Jan. 1 to June 30, 76 cents July 1 to Dec. 31)", "https://www.irs.gov/tax-professionals/standard-mileage-rates"),
             ("IRS: Topic 554, Self-employment tax", "https://www.irs.gov/taxtopics/tc554"),
             ("IRS: Instructions for Forms 1099-MISC and 1099-NEC", "https://www.irs.gov/instructions/i1099mec"),
             ("IRS: Estimated taxes", "https://www.irs.gov/businesses/small-businesses-self-employed/estimated-taxes"),
             ("NJ Division of Taxation: 2026 NJ-1040 instructions, Schedule NJ-BUS-1 (checked Jan. 1, 2027)", "https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf"),
             ("NJ Division of Taxation: Estimated payments (checked Jan. 1, 2027)", "https://www.nj.gov/treasury/taxation/njit20.shtml"),
             ("NJ Division of Taxation: S&U-3, Contractors and New Jersey Taxes (PDF)", "https://www.nj.gov/treasury/taxation/pdf/pubs/sales/su3.pdf")],
    cta=("Paid by the job? Let's get your taxes right.",
         "Book a 30-minute call or phone " + TEL + ". Tell us your trade and how customers pay you, and we'll quote your return before any work starts."),
    service=("Taxes and bookkeeping for contractors and trades",
             "Tax preparation and bookkeeping for contractors and trades (Schedule C, cash and app income, 1099-NEC for subcontractors, vehicle and equipment depreciation, estimated taxes)",
             "Self-employed contractors and local trades businesses"),
    crumb="Contractor and trades taxes",
    ad_kw=["contractor taxes", "taxes for tradesmen", "plumber taxes", "electrician taxes"],
)


CRED = ("Your return is prepared by Zain Merchant and his team of tax and accounting experts. "
        "Zain: ACCA · Big Four (ex-PwC) · PTIN/EFIN tax preparer.")
FINE = ("General information, not tax advice for your situation. State returns are not available for Connecticut, Maryland or Oregon. "
        "Reading this page or booking a call doesn't create a client relationship.")


def service_node(c):
    url = BASE + "/" + c["slug"] + "/"
    name, stype, aud = c["service"]
    o = seo._offer
    return {"@type": "Service", "@id": url + "#service", "name": name, "url": url, "serviceType": stype,
            "description": c["desc"], "provider": {"@id": seo.ORG_ID}, "areaServed": {"@type": "Country", "name": "United States"},
            "audience": {"@type": "Audience", "audienceType": aud},
            "offers": _offers(c, url, o)}


def _offers(c, url, o):
    """A page can list its own approved prices (offers) or drop the $300/month bookkeeping line (books_offer=False)."""
    if c.get("offers"):
        return [o(n, p, d, url=url + "#services") for n, p, d in c["offers"]]
    out = [o(c["services"][0][1], None, "Quoted up front.", url=url + "#services")]
    if c.get("books_offer", True):
        out = [o(c["services"][0][1], None, "Quoted up front by return type.", url=url + "#services")] if c["slug"] != "online-seller-bookkeeping" else []
        out.append(o("Bookkeeping", 300, "Monthly bookkeeping from $300/month.", url=BASE + "/services/#bookkeeping"))
    return out


def build_one(c):
    url = BASE + "/" + c["slug"] + "/"
    nice = date.fromisoformat(c.get("checked", CHECKED)).strftime("%B %-d, %Y")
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
<section class="wrap llc-sec" id="services" aria-labelledby="sv-h"><div class="sec-hd"><span class="eyebrow eb-dark">Services</span><h2 id="sv-h">{esc(c.get("sv_h", "Tax and bookkeeping services."))}</h2>
<p>{esc(c.get("sv_p", "Pick one or combine them. Tax returns are quoted up front once we know your situation."))}</p></div>
<div class="pk br-pk">{"".join(cards)}</div></section>
<section class="wrap llc-sec" aria-labelledby="how-h"><div class="sec-hd"><span class="eyebrow eb-dark">How it works</span><h2 id="how-h">How it works with us.</h2></div>
<div class="br-steps">{steps}</div>
<p class="br-cred">{esc(c.get("cred", CRED))}</p></section>
<section class="wrap llc-sec" id="compare" aria-labelledby="cmp-h"><div class="sec-hd"><span class="eyebrow eb-dark">Compare</span><h2 id="cmp-h">{esc(c["cmp_h"])}</h2>
<p>{esc(c["cmp_p"])}</p></div>
<div class="cmp-tw"><table class="tbl br-cmp"><thead><tr><th></th><th>{esc(c["cmp_cols"][0])}</th><th>{esc(c["cmp_cols"][1])}</th></tr></thead><tbody>
{rows}
</tbody></table></div>
<p class="br-note">{c["tools"]}</p></section>
{lead_box.lead_box(lb[0], lb[1], lb[2], lb[3], lb[4], lb[5], example=lb[6])}
<section class="wrap llc-sec faqs" id="faqs" aria-labelledby="faq-h"><div class="sec-hd"><span class="eyebrow eb-dark">Questions</span><h2 id="faq-h">{esc(c["faq_h"])}</h2></div>{faq}</section>
<section class="wrap llc-sec" aria-labelledby="src-h"><div class="sec-hd"><span class="eyebrow eb-dark">Sources</span><h2 id="src-h">{esc(c.get("src_h", "Checked against the IRS."))}</h2></div>
<div class="br-src"><div class="sources"><ul>{src}</ul><p class="factline">Facts checked against the pages above on {nice}.</p></div></div></section>
{cta(c["cta"][0], c["cta"][1])}
{ui_kit.fineprint(c.get("fine", FINE))}
</main>'''
    faq_ld = {"@type": "FAQPage", "@id": url + "#faq", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", "", a)}}
        for q, a in c["faq"]]}
    ld = seo.graph(url, c["service"][0], c["desc"], service_node(c), faq_ld,
                   crumb=[("Home", BASE + "/"), ("Services", BASE + "/services/"), (c["crumb"], url)],
                   extra={"mainEntity": {"@id": url + "#service"}})
    return write(c["slug"], page(c["title"], c["desc"], url, body, ld, active="s", keywords=c["keywords"]))


def build_all():
    return [build_one(NURSE), build_one(TRUCK), build_one(FOREIGN), build_one(TRADES)]


if __name__ == "__main__":
    print(build_all())
