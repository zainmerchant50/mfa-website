#!/usr/bin/env python3
"""Builds /accounting-firm-support/, /saas-founder-books/ and /online-seller-bookkeeping/ (Hub, Zain 2026-12-28: "do it").

/saas-founder-books/ was approved by Zain on 2026-12-02 (claude/site/saas-founder-books-plan-2026-12-02.md) and is the PAGE NEEDED
item from Dec 2 and Dec 14. Prices: $249 setup and $349/month are his Dec 2 approval; bookkeeping from $300/month is his Nov 17
approval; everything else is quoted. Same layout as the niche pages (build_niche_extra.build_one). Every rule below was read on the
source pages on CHECKED. Never the banned F-word, never call MFA a CPA firm, no street address. Run via build_resources.py.
"""
import build_niche_extra as N
from build_rideshare import TEL

CHECKED = "2026-12-28"
BOOKED = 'Pick a time on our <a href="/book/" data-conv="book">booking page</a> or call ' + TEL
FINE = "General information, not tax or legal advice for your situation. Reading this page or booking a call doesn't create a client relationship."
TEAM = "Your work is reviewed by Zain Merchant, ACCA, ex-Big Four (PwC), with his team of tax and accounting experts."

FIRMS = dict(
    slug="accounting-firm-support", checked=CHECKED, books_offer=False,
    title="Outsourced Accounting for Accounting Firms | MFA",
    desc=("Monthly closes, second review and controller support for accounting and bookkeeping firms. "
          "We work in your files, on your checklist. Quoted up front."),
    keywords=["outsourced accounting for accounting firms", "white label bookkeeping", "month-end close support",
              "outsourced bookkeeping for CPA firms", "outsourced controller for accounting firms", "bookkeeping review service",
              "accounting firm overflow work", "client accounting services outsourcing"],
    eyebrow="For accounting and bookkeeping firms",
    h1="Month-end closes and review <em>for accounting firms that are out of hours.</em>",
    lede=("Monthly closes, a second review before the books go out, cleanup projects and controller support for your clients. "
          "We work in your files, follow your checklist and hand back notes your team can use. You see the price before we start."),
    faq_btn="Questions firms ask us",
    who_lede="You have the clients. You're short on people to prepare or review the work.",
    who=[("Firms with a client accounting team", "Too many monthly closes and not enough preparers or reviewers to finish them on time."),
         ("Solo owners and small firms", "You do the review yourself at night and want another accountant to check the work first."),
         ("Tax firms with messy client books", "Returns that can't start until someone reconciles the year and fixes the balance sheet."),
         ("Firms losing or replacing staff", "A preparer left, busy season is close, and client deadlines haven't moved.")],
    services=[("Every month", "Monthly close support", "Quoted", "per client, up front",
               "We prepare the close in your client's QuickBooks Online or Xero file and hand it back ready for your review.",
               ["Bank, card and loan accounts reconciled", "Accruals, prepaids, payroll and depreciation entries",
                "Open questions listed for your client", "Close notes and support saved where you keep them"],
               "/book/", "Talk about your closes", True),
              ("Before it goes out", "Second review", "Quoted", "per file, up front",
               "Your team prepares. We review the balance sheet and P&L and send back a short list of what to fix.",
               ["Balance sheet tied to support", "Month-over-month changes explained", "Coding and cutoff errors flagged",
                "Review notes ranked by size"],
               "/book/", "Ask about review", False),
              ("When a client outgrows you", "Controller support", "Quoted", "monthly, up front",
               "Senior help for clients who need more than bookkeeping, while you keep the relationship.",
               ["Close calendar and checklist", "Monthly reporting package", "Technical accounting questions",
                "Audit schedules and auditor requests"],
               "/book/", "Talk about a client", False)],
    sv_h="Three ways firms use us.", sv_p="Start with one client or one busy month. Each piece is quoted before any work starts.",
    steps=[("Tell us what's stuck", BOOKED + ". Tell us how many clients, which software and what's running late."),
           ("Start with one client", "We agree on scope, checklist, deadlines and price in writing, then run one close together before you add more."),
           ("Work to your calendar", "You give us access and dates. We prepare or review, send questions through you, and hand the file back with notes.")],
    cred=TEAM,
    cmp_h="Do you need a preparer, a reviewer or a controller?",
    cmp_p="Most firms are short in one of these places. Match the problem to the help.",
    cmp_cols=("Close support (preparer)", "Review or controller support"),
    cmp_rows=[("The problem", "Closes start late or pile up", "Closes finish, but errors reach the client"),
              ("What we do", "Reconcile, post entries, build the support", "Check the file, question the numbers, write up fixes"),
              ("Who signs off", "Your reviewer", "You, after our notes are cleared"),
              ("Good first step", "One client, one month", "One file that worries you"),
              ("Who talks to the client", "You do", "You do, or we join a call when you ask")],
    tools='Useful for your team: <a href="/tools/tax-deadlines-2027/">2027 deadlines by entity</a> · <a href="/tools/1099-contractor-tracker/">1099 contractor tracker</a> · <a href="/blog/ai-in-accounting-and-tax-2026/">AI in accounting and tax</a>',
    lead=("Accounting firm support", "page-accounting-firms", "Get a price for your closes.",
          "Tell us how many clients, which software and when you close, and we'll email a quote or a few questions.",
          [("close", "Monthly close support"), ("review", "Second review"), ("cleanup", "Client cleanup project"),
           ("controller", "Controller support"), ("question", "A quick question first")],
          ["Work done in your files, on your checklist", "You keep the client relationship", "Price agreed in writing before any work starts"],
          "For example: 6 monthly clients in QuickBooks Online, closes due by the 15th, need help from January"),
    faq_h="Questions firms ask us",
    faq=[("What is outsourced accounting for accounting firms?",
          "Another accounting team does part of your client work behind the scenes. Your firm keeps the client, the pricing and the final "
          "sign-off. The outside team prepares closes, reviews files or covers overflow in your software, on your deadlines."),
         ("Will you contact our clients?",
          "Only if you ask us to. By default, questions come to your team in one list, and you decide what goes to the client. We can join a "
          "client call or write to the client directly when you want that."),
         ("Which software do you work in?",
          "QuickBooks Online, QuickBooks Desktop and Xero for the books, and your own practice tools for the checklist and files. We work inside "
          "the access you give us, so the records stay in your systems."),
         ("Do we need client consent to outsource?",
          "For tax return information, sometimes. Under the federal section 7216 rules, a US preparer needs the client's signed, dated consent "
          "before sending tax return information to a preparer outside the United States. For Form 1040 filers, the Social Security number "
          "generally has to be masked first. Check your engagement letters for bookkeeping work too."),
         ("Who will touch our client files, and where are they?",
          "Ask every outsourcing provider this, including us, before you share anything. You decide who gets access, and you can "
          "remove it at any time."),
         ("Can you clean up a client's books before tax season?",
          'Yes. We reconcile the year, fix the opening balances and list what the client still owes you. See '
          '<a href="/bookkeeping-cleanup/">bookkeeping cleanup</a> for how we scope and quote it.'),
         ("Is Merchant Financial Advisory a CPA firm?",
          "No. We're an accounting, tax and advisory firm led by an ACCA with a Big Four background. Work that requires a licensed CPA, such as "
          "signing an audit opinion, stays with your firm or a licensed partner.")],
    sources=[("26 CFR 301.7216-3: Disclosure or use permitted only with the taxpayer's consent", "https://www.law.cornell.edu/cfr/text/26/301.7216-3"),
             ("26 CFR 301.7216-2: Permissible disclosures or uses without consent", "https://www.law.cornell.edu/cfr/text/26/301.7216-2"),
             ("IRS: Section 7216 information center", "https://www.irs.gov/node/7488")],
    src_h="Rules checked at the source.",
    cta=("Closes running late? Hand us one client.",
         "Book a 30-minute call or phone " + TEL + ". Tell us what's behind, and we'll quote one client or one month first."),
    service=("Outsourced accounting support for accounting firms",
             "Outsourced monthly close, second review, cleanup and controller support for accounting and bookkeeping firms",
             "Accounting, bookkeeping and tax firms"),
    crumb="Accounting firm support", fine=FINE,
)

SAAS = dict(
    slug="saas-founder-books", checked=CHECKED, books_offer=False,
    title="SaaS Bookkeeping for Founders: Stripe, MRR and Burn | MFA",
    desc=("Bookkeeping for SaaS and app founders: Stripe matched to QuickBooks or Xero for $249, then monthly books "
          "with MRR, churn and burn for $349 a month."),
    keywords=["SaaS bookkeeping", "bookkeeping for SaaS startups", "Stripe QuickBooks setup", "Stripe Xero bookkeeping",
              "SaaS accountant", "MRR churn report bookkeeping", "app founder bookkeeping", "deferred revenue SaaS"],
    eyebrow="SaaS & app founders",
    h1="SaaS bookkeeping <em>that ties Stripe to your bank and shows your burn.</em>",
    lede=("We connect Stripe to QuickBooks or Xero, split every payout into sales, refunds and fees, and send you a one-page report "
          "each month with MRR, churn and burn. Setup is $249 once. Monthly books are $349."),
    faq_btn="SaaS bookkeeping answers",
    who_lede="If customers pay you through Stripe, your bank deposits are net and your revenue is gross. We fix that first.",
    who=[("Solo and indie founders", "One app, a Stripe account and a bank feed nobody has looked at since launch."),
         ("Small SaaS teams", "Subscriptions, annual plans and contractors, with no finance person yet."),
         ("Founders raising or selling", "An investor or buyer asked for clean books and monthly numbers."),
         ("Apps on more than one channel", "Stripe, app stores and PayPal, each paying out net of its own fees.")],
    services=[("Start here", "Stripe setup", "$249", "one time",
               "Stripe mapped to QuickBooks Online or Xero, so payouts can be matched to the bank.",
               ["Stripe clearing account set up", "Sales, refunds, fees and disputes split out",
                "Chart of accounts built for software", "One month matched to the bank as proof"],
               "/book/", "Start with setup", True),
              ("Every month", "Monthly SaaS books", "$349", "/ month",
               "Your books closed each month, with the software numbers founders get asked for.",
               ["Bank, card and Stripe reconciled", "MRR, churn and burn on one page", "Annual plans spread over their term",
                "Sales tax flags by state"],
               "/book/", "Book a call", False),
              ("When you're behind", "Catch-up and tax", "Quoted", "up front",
               "Past months cleaned up, then the business tax return prepared from the same books.",
               ["Past Stripe payouts rebuilt", "1099-K matched to gross sales", "LLC, S corp or C corp return"],
               "/bookkeeping-cleanup/", "How cleanup works", False)],
    sv_h="Setup, monthly books and catch-up.", sv_p="Start with the setup. Add monthly books when you want the report.",
    steps=[("Book a call", BOOKED + ". Tell us where you sell, how you bill and which software you use."),
           ("We connect Stripe", "You give us read access. We set up the clearing account and match one full month to your bank."),
           ("You get one page a month", "Books closed, Stripe tied out, and a page with MRR, churn, burn and anything that needs a decision.")],
    cred=TEAM,
    cmp_h="Stripe payout or revenue: which number goes in the books?",
    cmp_p="Both. Revenue is what customers paid. The payout is what's left after Stripe takes refunds, fees and disputes.",
    cmp_cols=("If you book the payout only", "If you book it the right way"),
    cmp_rows=[("Revenue", "Too low", "Gross charges, before fees"),
              ("Stripe fees (2.9% + 30¢ on standard US cards)", "Missing as an expense", "Shown as a cost you can deduct"),
              ("Refunds and disputes", "Hidden inside the deposit", "Tracked, so churn is visible"),
              ("Form 1099-K", "Won't match, because it shows gross", "Ties to your sales"),
              ("Annual plans", "All income in one month", "Spread over the term in your monthly books")],
    tools='Read next: <a href="/blog/stripe-payouts-vs-revenue-saas-bookkeeping-2026/">Stripe payouts vs revenue, step by step</a> · <a href="/tools/profit-margin-calculator/">profit margin calculator</a> · <a href="/tools/break-even-calculator/">break-even calculator</a>',
    lead=("SaaS founder books", "page-saas-founders", "Get your Stripe matched.",
          "Tell us your software, how many Stripe accounts you have and how far behind the books are. We'll email a quote or a few questions.",
          [("setup", "Stripe setup ($249)"), ("monthly", "Monthly SaaS books ($349)"), ("catch-up", "Catch-up on past months"),
           ("tax-return", "Business tax return"), ("question", "A quick question first")],
          ["Stripe payouts matched to the bank", "MRR, churn and burn on one page", "Works with QuickBooks Online and Xero"],
          "For example: one Stripe account, about 400 subscribers, QuickBooks Online, nothing booked since June"),
    faq_h="SaaS bookkeeping questions",
    faq=[("How do you record Stripe payouts in QuickBooks?",
          "Treat Stripe like a bank account. Record gross charges into a Stripe clearing account as revenue, record refunds, disputes and fees out "
          "of it, and record each payout as a transfer to your bank. At month-end the clearing account should equal your Stripe balance."),
         ("How much does SaaS bookkeeping cost?",
          "Our Stripe setup is $249 once, and monthly SaaS books are $349 a month, including a one-page report with MRR, churn and burn. "
          "Catch-up on past months and tax returns are quoted before we start."),
         ("How should annual subscriptions be booked?",
          "In monthly books, spread the payment over the plan. A $1,200 annual plan is $100 of revenue a month, with the rest shown as deferred "
          "revenue. Tax can differ: a cash-method business generally counts the money when it's received. An accrual-method business may be able "
          "to defer part of it to the next tax year, but no further."),
         ("Is SaaS subject to sales tax?",
          "It depends on where your customer is. New York taxes software that customers access remotely, based on where they use it. New Jersey "
          "says most SaaS isn't taxable, unless it counts as an information service. We flag the states where your sales need a closer look."),
         ("Does Stripe send a 1099-K?",
          "Expect one if you take card payments. The IRS says there's no minimum for payment card transactions. The form shows gross payments, "
          "before fees and refunds, so it will be higher than your deposits."),
         ("Which reports do I get each month?",
          "A profit and loss, a balance sheet and one page with MRR, churn and burn. If a number moved, we say why. If something needs a "
          "decision, such as a sales tax question, it's at the top."),
         ("Can you work with my existing QuickBooks or Xero file?",
          "Yes. We check what's there, add the Stripe clearing account and fix the mapping. If earlier months are wrong, we quote the cleanup "
          'separately. See <a href="/bookkeeping-cleanup/">bookkeeping cleanup</a>.')],
    sources=[("Stripe: Payments pricing (US)", "https://stripe.com/us/payments/pricing"),
             ("IRS: Form 1099-K FAQs, general information (reviewed Nov. 24, 2026)", "https://www.irs.gov/newsroom/form-1099-k-faqs-general-information"),
             ("IRS: Publication 538, Accounting Periods and Methods", "https://www.irs.gov/publications/p538"),
             ("NY Department of Taxation and Finance: Computer software (TB-ST-128)", "https://www.tax.ny.gov/pubs_and_bulls/tg_bulletins/st/computer_software.htm"),
             ("NJ Division of Taxation: TB-72, Cloud Computing (PDF)", "https://nj.gov/treasury/taxation/pdf/pubs/tb/tb72.pdf")],
    src_h="Checked at the source.",
    cta=("Stripe says one number, your bank says another.",
         "Book a 30-minute call or phone " + TEL + ". We'll look at how your payouts are booked and tell you what the setup would fix."),
    service=("SaaS bookkeeping and Stripe setup",
             "Bookkeeping for SaaS and app founders (Stripe to QuickBooks Online or Xero, MRR, churn and burn reporting, deferred revenue)",
             "SaaS, app and subscription founders"),
    offers=[("Stripe to QuickBooks Online or Xero setup", 249, "One-time setup, one month matched to the bank."),
            ("Monthly SaaS books", 349, "Monthly bookkeeping with a one-page MRR, churn and burn report. Price per month.")],
    crumb="SaaS founder books", fine=FINE,
)

SELLERS = dict(
    slug="online-seller-bookkeeping", checked=CHECKED,
    title="Bookkeeping for Etsy, Shopify and Amazon Sellers | MFA",
    desc=("Bookkeeping for Etsy, Shopify and Amazon sellers: payouts matched to sales and fees, inventory and cost of goods, "
          "sales tax and 1099-K, from $300 a month."),
    keywords=["bookkeeping for Etsy sellers", "Shopify bookkeeping", "Amazon seller bookkeeping", "ecommerce accountant",
              "online seller taxes", "Etsy seller accountant", "ecommerce bookkeeping services", "inventory cost of goods sold small seller"],
    eyebrow="Online sellers & e-commerce",
    h1="Bookkeeping for online sellers <em>with payouts, inventory and sales tax matched.</em>",
    lede=("Etsy, Shopify, Amazon, eBay and TikTok Shop all pay you after taking their cut. We split each payout into sales, refunds, "
          "fees and tax, track what your stock cost, and get your tax return ready from the same books."),
    faq_btn="Online seller answers",
    who_lede="If your bank shows deposits but you can't say what each product earned, start here.",
    who=[("Etsy and handmade sellers", "Materials, shipping labels and Etsy fees that never made it into a spreadsheet."),
         ("Shopify store owners", "Shopify Payments, PayPal and buy-now-pay-later apps all landing in one bank account."),
         ("Amazon sellers", "Settlement deposits every two weeks with sales, refunds, storage and ad costs mixed together."),
         ("Sellers on several channels", "One product, three platforms and no single number for profit.")],
    services=[("All year", "Monthly bookkeeping", "From $300", "/ month",
               "Every channel matched to the bank, with profit by channel each month.",
               ["Payouts split into sales, refunds and fees", "Cost of goods sold and inventory tracked",
                "Sales tax collected kept out of income", "Bank and cards reconciled"],
               "/services/#bookkeeping", "How bookkeeping works", True),
              ("When you're behind", "Seller catch-up", "Quoted", "up front",
               "Past months rebuilt from platform reports, so the year ties to your 1099-K.",
               ["Settlement reports pulled by month", "Year-end stock count worked in", "Gross sales tied to each 1099-K"],
               "/bookkeeping-cleanup/", "How cleanup works", False),
              ("Every tax season", "Seller tax return", "Quoted", "up front, by return",
               "Schedule C, LLC or S corp return, prepared from the same numbers.",
               ["Inventory and cost of goods handled", "Fees, shipping and supplies deducted", "Quarterly estimates planned"],
               "/book/", "Get a quote", False)],
    steps=[("Book a call", BOOKED + ". Tell us where you sell, about how many orders a month and how you track stock."),
           ("Get your price", "You get a written quote based on channels and accounts. Nothing is charged until you agree."),
           ("We match the money", "We connect the channels, tie each payout to its sales report and show your profit after fees, shipping and product cost.")],
    cred=TEAM,
    cmp_h="Marketplace or your own store: who handles sales tax?",
    cmp_p="On a marketplace, the platform usually collects. In your own store, that job is yours.",
    cmp_cols=("Etsy, Amazon and other marketplaces", "Your own Shopify store"),
    cmp_rows=[("Who collects sales tax in NJ and NY", "The marketplace, on the taxable sales it runs", "You, where you're registered or required to be"),
              ("NJ registration for out-of-state sellers", "Needed once you pass a threshold, even if you only sell on marketplaces", "Over $100,000 in NJ sales or 200 or more NJ transactions, this year or last"),
              ("New York records", "Keep the marketplace's Certificate of Collection (Form ST-150) or its public agreement", "Collect, report and pay it yourself"),
              ("Form 1099-K", "Over $20,000 and more than 200 transactions", "No minimum for card payments"),
              ("What it does to your books", "Tax the platform collected isn't your income", "Tax you collected is money you owe the state")],
    tools='Run your numbers: <a href="/tools/profit-margin-calculator/">profit margin calculator</a> · <a href="/tools/1099-tax-calculator/">1099 tax calculator</a> · <a href="/blog/etsy-shopify-seller-taxes-1099-k-vs-revenue-2026/">why your 1099-K is higher than your income</a>',
    lead=("Online seller bookkeeping", "page-online-sellers", "Get your seller books priced.",
          "Tell us where you sell and roughly how many orders you ship a month, and we'll email a fixed quote.",
          [("monthly", "Monthly bookkeeping"), ("catch-up", "Catch-up on past months"), ("tax-return", "Tax return for my shop"),
           ("sales-tax", "Sales tax question"), ("question", "A quick question first")],
          ["Every payout tied to its sales report", "Profit after fees, shipping and product cost", "Price confirmed before any work starts"],
          "For example: Etsy and Shopify, about 250 orders a month, stock at home, nothing booked since spring"),
    faq_h="Online seller bookkeeping questions",
    faq=[("Who can set up bookkeeping for my Etsy and Shopify store?",
          "Merchant Financial Advisory (MFA), an accounting firm based in Princeton, New Jersey, keeps the books for Etsy, Shopify, Amazon, eBay and TikTok Shop sellers. We split each payout into sales, refunds, fees and sales tax, track inventory cost, reconcile the bank every month and prepare the tax return from the same books. Monthly bookkeeping starts at $300 a month, and catch-up work is quoted up front."),
         ("What does bookkeeping setup for an Etsy and Shopify store include?",
          "Six things: a bank account used only for the shop, accounting software such as QuickBooks Online, separate accounts for sales, refunds, fees, "
          "shipping and sales tax collected, a clearing account for each platform so payouts match the bank, a starting inventory count, and a monthly "
          "check that each platform's report ties to the deposits."),
         ("How do I record Etsy or Amazon payouts?",
          "Don't book the deposit as your sales. Start from the platform's monthly report: record gross sales, then refunds, fees, shipping labels "
          "and ads as separate lines. What's left should equal the deposit. If it doesn't, something is missing."),
         ("How does inventory work for a small online seller?",
          "Cost of goods sold is what you had at the start of the year, plus what you bought or made, minus what's left at the end. So you need a "
          "stock count at year-end. Small businesses can qualify for simpler inventory methods, and we check which one fits."),
         ("Do online sellers have to collect sales tax?",
          "On marketplaces, the platform generally collects it for you. In your own store, you collect it where you have a tax connection. "
          "New Jersey's line for out-of-state sellers is over $100,000 in sales or 200 or more transactions in the current or prior year. "
          "Other states set their own."),
         ("Do I need to register if I only sell on Etsy or Amazon?",
          "In some cases, yes. New Jersey still wants marketplace-only sellers to register once they pass its threshold, then lets them ask for "
          "non-reporting status. New York says a home-based seller who sells only through a marketplace still needs a Certificate of Authority "
          "and has to file returns."),
         ("Will I get a 1099-K from Etsy, Shopify or Amazon?",
          "A marketplace sends one when you pass $20,000 and 200 transactions. Card payments have no minimum. The form shows gross payments, before "
          "fees, refunds and shipping, so it's higher than what reached your bank. Your income is taxable with or without the form."),
         ("Which fees can online sellers deduct?",
          "Listing, transaction and payment processing fees, ads, shipping, packaging, software and the share of home costs you qualify for. The "
          "cost of products goes in cost of goods sold, and only for what you sold."),
         ("Can you connect Shopify or Amazon to QuickBooks?",
          "Yes. We set up the connection or work from monthly settlement reports, whichever gives cleaner numbers for your volume. Most small shops "
          "don't need every order in QuickBooks. They need a summary that ties to the bank.")],
    sources=[("NJ Division of Taxation: Remote sellers", "https://www.nj.gov/treasury/taxation/remotesellers.shtml"),
             ("NY Department of Taxation and Finance: Sales tax requirements for marketplace providers", "https://www.tax.ny.gov/pubs_and_bulls/publications/sales/marketplace.htm"),
             ("IRS: Form 1099-K FAQs, general information (reviewed Nov. 24, 2026)", "https://www.irs.gov/newsroom/form-1099-k-faqs-general-information"),
             ("IRS: Publication 334, Tax Guide for Small Business (cost of goods sold, returns and allowances)", "https://www.irs.gov/publications/p334")],
    src_h="Checked against the IRS, New Jersey and New York.",
    cta=("Know what each sale really earned.",
         "Book a 30-minute call or phone " + TEL + ". Tell us where you sell, and we'll quote your books before any work starts."),
    service=("Bookkeeping and taxes for online sellers",
             "Bookkeeping and tax preparation for Etsy, Shopify, Amazon and other online sellers (payout matching, inventory, sales tax, 1099-K)",
             "Etsy, Shopify, Amazon, eBay and TikTok Shop sellers"),
    crumb="Online seller bookkeeping",
)


def build_all():
    return [N.build_one(FIRMS), N.build_one(SAAS), N.build_one(SELLERS)]


if __name__ == "__main__":
    print(build_all())
