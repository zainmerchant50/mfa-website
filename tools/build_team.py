#!/usr/bin/env python3
"""Builds /team/ (Hub): "Meet the team" page.

Zain 2026-12-24: "pull Bilal Malik's profile from his website norwell advisory and create a meet the team page where his
profile is also shown next to mine and then his picture ... We will add other people on our site for the team."
Bilal's facts and photo come from norwelladvisory.com/about; Hassan's from probadvisors.com (read 2026-12-24).
Zain 2026-12-24: don't name partners' own firms; describe them the usual way (role here, background, past employers). Zain's facts match /authors/zain-merchant/.
To add a person: append a dict to TEAM (photo goes in site/team/<slug>.jpg, 4:5 portrait; no photo shows initials).
Never "free", never "CPA" for Zain or MFA, no street address. New public claims need Zain's yes.
Run via tools/build_resources.py (it calls build() and lists the URL in the sitemap).
"""
import seo
import ui_kit
from build_resources import page, write, esc, BASE

URL = BASE + "/team/"
TITLE = "Meet the Team | Merchant Financial Advisory (MFA)"
DESC = ("Meet the team behind Merchant Financial Advisory: Zain Merchant, ACCA, founder and principal, and our "
        "partners, with Big Four audit backgrounds.")

TEAM = [
    {
        "slug": "zain-merchant", "name": "Zain Merchant, ACCA", "short": "Zain", "initials": "ZM",
        "role": "Founder & Principal", "photo": "/team/zain-merchant.jpg",
        "bio": [
            "Zain founded Merchant Financial Advisory and leads every client engagement. He has over 10 years of "
            "accounting, audit and tax experience.",
            "Before MFA, he worked at PwC in New York on audits, SOX and internal-controls engagements for Fortune 500 "
            "financial services clients, with a rotation through tax. Today he helps individuals, freelancers and small "
            "and mid-sized businesses keep clean books, stay on top of IRS and New Jersey deadlines and plan their taxes.",
        ],
        "creds": ["ACCA", "CPA candidate", "Big Four (ex-PwC)", "PTIN/EFIN tax preparer", "QuickBooks ProAdvisor"],
        "links": [("LinkedIn", seo.LINKEDIN_ZAIN), ("Articles by Zain", "/authors/zain-merchant/")],
        "same_as": [seo.LINKEDIN_ZAIN],
    },
    {
        "slug": "bilal-malik", "name": "M. Bilal Malik", "short": "Bilal", "initials": "BM",
        "role": "Partner", "photo": "/team/bilal-malik.jpg",
        "bio": [
            "Bilal works with Zain on MFA's tax clients, including individuals, international students and small "
            "businesses, and oversees bookkeeping and tax engagements from start to finish.",
            "Earlier in his career he worked in audit and assurance at Deloitte and Grant Thornton, including investment "
            "funds and fintech, with a focus on financial reporting and internal controls.",
        ],
        "creds": ["CTEC Registered Tax Preparer", "Authorized IRS e-file Provider", "QuickBooks Online ProAdvisor",
                  "Certified Business Accountant (CBA), ICAP", "MBA"],
        "links": [],
        "same_as": [],
    },
    {
        "slug": "hassan-raza", "name": "Hassan Raza", "short": "Hassan", "initials": "HR",
        "role": "Partner", "photo": "/team/hassan-raza.jpg",
        "bio": [
            "Hassan brings about 10 years of audit, financial reporting and tax experience. He was a manager at PwC "
            "in New York and earlier worked with PwC in the Middle East, then served as a financial controller and "
            "financial reporting manager for large hospitality and diversified business groups.",
            "Today he leads fractional CFO, US GAAP financial statement, audit readiness and federal tax work for "
            "individuals, C corps, S corps and partnerships across the US and Canada. He is based in New York.",
        ],
        "creds": ["ACCA", "US CPA exams passed", "IRS Certifying Acceptance Agent", "Big Four (ex-PwC)", "US GAAP & IFRS",
                  "MBA"],
        "links": [],
        "same_as": [],
    },
]

CSS = """<style>
.tm-hero{background:var(--navy,#10233F);color:#fff;padding:72px 0 56px}
.tm-hero h1{color:#fff;font-family:'Cormorant Garamond',Georgia,serif;font-size:clamp(34px,5vw,54px);line-height:1.08;margin:10px 0 14px}
.tm-hero h1 em{color:#E7C873;font-style:italic}.tm-hero p{max-width:660px;font-size:18px;color:#E8ECF2}
.tm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px;align-items:stretch}
.tm-card{background:#fff;border:1px solid #E3E6EC;border-radius:18px;overflow:hidden;display:flex;flex-direction:column;
  transition:transform .5s cubic-bezier(.16,1,.3,1),box-shadow .5s cubic-bezier(.16,1,.3,1)}
.tm-card:hover{transform:translateY(-4px);box-shadow:0 18px 40px rgba(16,35,63,.12)}
.tm-ph{aspect-ratio:4/5;max-height:440px;width:100%;background:linear-gradient(160deg,#10233F,#1B3A63);display:flex;align-items:center;justify-content:center;overflow:hidden}
.tm-ph img{width:100%;height:100%;object-fit:cover;object-position:50% 22%;display:block;transition:transform .9s cubic-bezier(.16,1,.3,1)}
.tm-card:hover .tm-ph img{transform:scale(1.03)}
.tm-ini{width:150px;height:150px;border-radius:50%;border:2px solid #B08D3F;color:#E7C873;display:flex;align-items:center;justify-content:center;
  font-family:'Cormorant Garamond',Georgia,serif;font-size:58px;letter-spacing:.04em}
.tm-body{padding:26px 26px 28px;display:flex;flex-direction:column;gap:12px;flex:1}
.tm-role{color:#B08D3F;font-weight:700;font-size:12.5px;letter-spacing:.14em;text-transform:uppercase;margin:0}
.tm-body h3{font-family:'Cormorant Garamond',Georgia,serif;font-size:30px;line-height:1.1;margin:0}
.tm-body p{margin:0;line-height:1.6}
.tm-creds{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 0;padding:0;list-style:none}
.tm-creds li{border:1px solid #B08D3F;color:#7A5F22;border-radius:999px;padding:5px 12px;font-size:13px;line-height:1.2}
.tm-links{display:flex;flex-wrap:wrap;gap:14px;margin-top:auto;padding-top:6px}
.tm-links a{font-weight:600;color:#10233F;text-decoration:none;border-bottom:1px solid #B08D3F}
.tm-links a:hover{color:#B08D3F}

@media(max-width:820px){.tm-grid{grid-template-columns:1fr}.tm-ph{max-height:420px}}
@media(prefers-reduced-motion:reduce){.tm-card,.tm-ph img{transition:none}.tm-card:hover{transform:none}.tm-card:hover .tm-ph img{transform:none}}
.tm-grid .tm-card:nth-child(2){transition-delay:.12s}.tm-grid .tm-card:nth-child(3){transition-delay:.24s}.tm-grid .tm-card:nth-child(4){transition-delay:.36s}
.js .tm-card.rv .tm-ph img{transform:scale(1.08);transition:transform 1.4s cubic-bezier(.16,1,.3,1)}
.js .tm-card.rv.in .tm-ph img{transform:scale(1)}
.js .tm-card.rv.in:hover .tm-ph img{transform:scale(1.03)}
.js .tm-card.rv .tm-role{position:relative;display:inline-block}
.js .tm-card.rv .tm-role:after{content:"";position:absolute;left:0;bottom:-5px;height:2px;width:0;background:#B08D3F;transition:width .8s .35s cubic-bezier(.16,1,.3,1)}
.js .tm-card.rv.in .tm-role:after{width:28px}
.js .tm-card.rv .tm-creds li{opacity:0;transform:translateY(8px);transition:opacity .5s,transform .5s cubic-bezier(.16,1,.3,1)}
.js .tm-card.rv.in .tm-creds li{opacity:1;transform:none}
.tm-creds li:nth-child(1){transition-delay:.35s}.tm-creds li:nth-child(2){transition-delay:.42s}.tm-creds li:nth-child(3){transition-delay:.49s}.tm-creds li:nth-child(4){transition-delay:.56s}.tm-creds li:nth-child(5){transition-delay:.63s}.tm-creds li:nth-child(6){transition-delay:.7s}
.bk-wrap{max-width:1080px;margin:0 auto}
.bk-frame{background:#fff;border:1px solid var(--line, #e3dfd3);border-radius:14px;overflow:hidden;box-shadow:0 10px 30px rgba(16,35,63,.08)}
.bk-frame iframe{display:block;width:100%;height:760px;border:0}
.bk-alt{text-align:center;margin:14px 0 0;font-size:.9rem;color:var(--muted)}
@media(max-width:820px){.tm-grid .tm-card{transition-delay:0s!important}.bk-frame iframe{height:900px}}
@media(prefers-reduced-motion:reduce){.js .tm-card.rv .tm-ph img,.js .tm-card.rv .tm-creds li{transform:none!important;opacity:1!important;transition:none}.js .tm-card.rv .tm-role:after{width:28px;transition:none}}
</style>"""


def card(p):
    ph = (f'<img src="{esc(p["photo"])}" alt="{esc(p["name"])}, {esc(p["role"])}, Merchant Financial Advisory" '
          f'width="480" height="600" loading="lazy" decoding="async"/>' if p["photo"]
          else f'<span class="tm-ini" aria-hidden="true">{esc(p["initials"])}</span>')
    bio = "".join(f"<p>{esc(x)}</p>" for x in p["bio"])
    creds = "".join(f"<li>{esc(c)}</li>" for c in p["creds"])
    links = "".join(
        f'<a href="{esc(u)}"' + (' target="_blank" rel="noopener"' if u.startswith("http") else "") + f'>{esc(t)}</a>'
        for t, u in p["links"])
    return (f'<article class="tm-card card" id="{esc(p["slug"])}"><div class="tm-ph">{ph}</div><div class="tm-body">'
            f'<p class="tm-role">{esc(p["role"])}</p><h3>{esc(p["name"])}</h3>{bio}'
            f'<ul class="tm-creds" aria-label="Credentials and expertise">{creds}</ul><div class="tm-links">{links}</div></div></article>')


def person_ld(p):
    if p["slug"] == "zain-merchant":
        return None  # seo.graph() adds Zain's Person node (same facts as /authors/zain-merchant/)
    node = {"@type": "Person", "@id": URL + "#" + p["slug"], "name": p["name"], "jobTitle": p["role"],
            "worksFor": {"@id": seo.ORG_ID}, "description": " ".join(p["bio"])}
    if p["same_as"]:
        node["sameAs"] = p["same_as"]
    if p["photo"]:
        node["image"] = BASE + p["photo"]
    return node


def build():
    cards = "".join(card(p) for p in TEAM)
    body = f'''{CSS}<header class="tm-hero"><div class="wrap"><span class="eyebrow">Our team</span>
<h1>Meet the people <em>behind MFA.</em></h1>
<p>A small, senior team with Big Four audit backgrounds. You work directly with the people below, not a call center.</p>
<div class="hero-btns"><a class="btn btn-gold" href="#book-call" data-conv="book">Book a call</a><a class="btn btn-line" href="/services/">See our services</a></div></div></header>
<main>
<section class="wrap llc-sec" aria-labelledby="tm-h"><div class="sec-hd"><span class="eyebrow eb-dark">Leadership</span><h2 id="tm-h">Who you'll work with.</h2></div>
<div class="tm-grid">{cards}</div></section>
<section class="wrap llc-sec" aria-labelledby="tm-more-h"><div class="sec-hd"><span class="eyebrow eb-dark">Growing team</span><h2 id="tm-more-h">More of our team, soon.</h2>
<p>We also work with a bench of experienced accountants and tax preparers. We'll add their profiles here as our team grows.</p></div></section>
<section class="wrap llc-sec" id="book-call" aria-labelledby="tm-book-h"><div class="sec-hd"><span class="eyebrow eb-dark">Book a call</span><h2 id="tm-book-h">Talk to our team.</h2><p>Pick a time for a 30-minute consultation and tell us what you need help with.</p></div><div class="bk-wrap"><div class="bk-frame book-frame"><iframe src="https://calendar.google.com/calendar/appointments/schedules/AcZssZ2z1XCM1FcZDRE6VnHyWPfqXcgkL1-kxgrTJaKaM-0VCun9u0cVIziW87B0XAQGVXE51SZ0LOo9?gv=true" title="Book a consultation with Merchant Financial Advisory" loading="lazy"></iframe></div><p class="bk-alt">Calendar not loading? <a href="https://calendar.google.com/calendar/appointments/schedules/AcZssZ2z1XCM1FcZDRE6VnHyWPfqXcgkL1-kxgrTJaKaM-0VCun9u0cVIziW87B0XAQGVXE51SZ0LOo9" target="_blank" rel="noopener noreferrer" data-conv="book">Open the booking page</a> or email <a href="mailto:info@mfa-advisory.com">info@mfa-advisory.com</a>.</p></div></section>
</main>'''
    ld = seo.graph(URL, "Meet the Team", DESC, *[person_ld(p) for p in TEAM], kind="AboutPage",
                   crumb=[("Home", BASE + "/"), ("Meet the Team", URL)])
    html = page(TITLE, DESC, URL, body, ld, active="")
    return write("team", html)


if __name__ == "__main__":
    print(build())
