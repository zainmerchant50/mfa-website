#!/usr/bin/env python3
"""/tools/late-filing-penalty-calculator/ (Hub, Zain 2026-12-28: "do it but also post an article about this").

Failure to file (IRC 6651(a)(1)), failure to pay (6651(a)(2)), the 60-day minimum, IRS underpayment interest compounded daily, and the
per-owner penalty for Forms 1065 and 1120-S. Rates live in PEN below and are embedded in the page as JSON; calc.js holds the logic only.
Every figure was read on CHECKED at the pages in SRC. When a new quarter's rate or a new Rev. Proc. comes out, update PEN and CHECKED.
"""
import build_calculators as C
import lead_box

CHECKED = "2026-12-28"
SRC = [("IRS: Failure to file penalty (reviewed Dec. 23, 2026)", "https://www.irs.gov/payments/failure-to-file-penalty"),
       ("IRS: Failure to pay penalty (reviewed Dec. 4, 2026)", "https://www.irs.gov/payments/failure-to-pay-penalty"),
       ("IRS Rev. Proc. 2025-32, sections 4.52, 4.55 and 4.56 (returns due in 2027)", "https://www.irs.gov/pub/irs-drop/rp-25-32.pdf"),
       ("IRS: Quarterly interest rates", "https://www.irs.gov/payments/quarterly-interest-rates")]
PEN = {
    "ftf": 0.05, "ftp": 0.005, "ftf_max": 5, "ftp_max": 50, "own_max": 12,
    "min": {"2025": 510, "2026": 525, "2027": 535}, "owner": {"2025": 245, "2026": 255, "2027": 260},
    "due": {"ind": {"2024": ["2025-04-15", "2025-10-15"], "2025": ["2026-04-15", "2026-10-15"], "2026": ["2027-04-15", "2027-10-15"]},
            "ent": {"2024": ["2025-03-17", "2025-09-15"], "2025": ["2026-03-16", "2026-09-15"], "2026": ["2027-03-15", "2027-09-15"]}},
    "rates": [["2025-01-01", 0.07], ["2026-04-01", 0.06], ["2026-07-01", 0.07], ["2027-01-01", 0.08]], "rates_to": "2027-03-31",
}


def date_in(i, label, hint):
    return f'<div class="fld"><label for="{i}">{label}</label><input type="date" id="{i}"/><span class="hint">{hint}</span></div>'


def build():
    slug = "late-filing-penalty-calculator"
    f = C.Facts()
    grid = ('<div class="tcard"><h2>Your late return</h2><p class="sub">Federal penalties only. Nothing you type leaves your browser.</p>'
            f'<p class="factline">Rates checked {C.day(CHECKED)} on irs.gov</p>' +
            C.select("l-type", "Which return is late?", [("ind", "Personal return (Form 1040) or C corporation (Form 1120)"),
                                                         ("ent", "Partnership or LLC (Form 1065) or S corporation (Form 1120-S)")]) +
            C.select("l-year", "Tax year", [("2024", "2024 (due in 2025)"), ("2025", "2025 (due in 2026)"), ("2026", "2026 (due in 2027)")],
                     "Calendar-year filers", "2025") +
            C.select("l-ext", "Did you file an extension on time?", [("no", "No"), ("yes", "Yes")],
                     "An extension gives you more time to file. It doesn't give you more time to pay") +
            '<div id="l-tax-wrap">' + C.money("l-tax", "Tax you still owed on the due date", "After withholding, estimated payments and credits. Leave out penalties", "5,000") + "</div>" +
            C.numf("l-own", "Number of partners or shareholders", "Everyone who owned a share at any time in the year", "2", wid="l-own-wrap", hidden=True) +
            '<div class="fgrid">' + date_in("l-file", "Date you file", "Use today or your best guess") +
            '<div id="l-pay-wrap">' + date_in("l-pay", "Date you pay", "In full") + "</div></div></div>")
    kp = (C.kpi("k-tot", "Estimated penalties and interest", "wide gold") + C.kpi("k-ftf", "Late filing penalty") +
          C.kpi("k-ftp", "Late payment penalty") + C.kpi("k-int", "Interest on the tax"))
    res = C.result_card("Your estimate", kp, cta_label="Have us file it")
    below = C.math_card(sub="Follows the IRS failure-to-file and failure-to-pay rules. Part of a month counts as a full month.")
    info = """<h2>How much is the IRS penalty for filing late?</h2>
<p><strong>5% of the unpaid tax for each month or part of a month, up to 25%.</strong> If you also haven't paid, a 0.5% late payment penalty runs at the same time and the filing penalty drops to 4.5%, so the two together are 5% a month for the first five months. After that, the 0.5% keeps going until it reaches 25% on its own.</p>
<h2>What is the minimum late filing penalty?</h2>
<table class="tbl ctbl"><thead><tr><th>Return was due in</th><th>Minimum when more than 60 days late</th><th>Partnership or S corp, per owner per month</th></tr></thead><tbody>
<tr><td>2025 (tax year 2024)</td><td>$510 or 100% of the unpaid tax, whichever is less</td><td>$245</td></tr>
<tr><td>2026 (tax year 2025)</td><td>$525 or 100% of the unpaid tax, whichever is less</td><td>$255</td></tr>
<tr><td>2027 (tax year 2026)</td><td>$535 or 100% of the unpaid tax, whichever is less</td><td>$260</td></tr></tbody></table>
<h2>Is there a penalty if I'm due a refund?</h2>
<p>The late filing penalty is a percentage of unpaid tax, so with no unpaid tax a personal return has nothing to charge it on. File anyway: you can't get the refund without the return. Partnerships and S corporations are different. They're charged per owner, even when no tax is due.</p>
<h2>How is the S corp and partnership late penalty worked out?</h2>
<p>Multiply the monthly amount by the number of owners and by the months late, up to 12. Two shareholders and a 2025 Form 1120-S filed three months late is $255 × 2 × 3, or $1,530.</p>
<h2>Does an extension stop the penalties?</h2>
<p>It stops the late filing penalty until the extended due date. The late payment penalty and interest still run from the original date, because an extension to file isn't an extension to pay.</p>
<h2>Can the IRS remove a late filing penalty?</h2>
<p>Sometimes. You can ask for relief if you had reasonable cause, and we check that before you pay. File the return first, because the penalty grows each month until you do. Need it filed? See <a href="/late-tax-return/">late tax returns</a>, or read <a href="/blog/irs-late-filing-penalty-by-month-2027/">what a late return costs month by month</a>.</p>"""
    lead = lead_box.lead_box("Late return penalty", "calc-late-penalty", "Want the return filed this week?",
                             "Send us your estimate and we'll quote the late return, check whether you can ask for penalty relief, and tell you what to pay first.",
                             [("late-return", "File my late return"), ("business", "Late business return"), ("relief", "Penalty relief request"),
                              ("plan", "IRS payment plan"), ("question", "A quick question first")],
                             ["A fixed quote before any work starts", "Penalty relief checked before you pay", "Payment plan set up if you need one"],
                             calc=True, example="For example: 2025 return, Schedule C, owe about $4,000, got one IRS letter")
    return C.build_page(slug, "IRS Late Filing Penalty Calculator (2025–2027)",
                        "Estimate IRS late filing and late payment penalties plus interest, including the $525 and $535 minimums and the per-owner S corp penalty.",
                        "Late return penalties", "IRS late filing penalty calculator",
                        "See what a late return costs in penalties and interest, and what one more month adds.",
                        grid + res, below, info, {"pen": PEN}, "latepen", f, "Return already late?",
                        "We prepare late personal and business returns and check whether you can ask for penalty relief. Book a 30-minute consultation.",
                        extra_src=SRC, extra_checked=[CHECKED], lead=lead)


if __name__ == "__main__":
    print(build())
