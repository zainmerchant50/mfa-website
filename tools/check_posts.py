#!/usr/bin/env python3
"""Blog quality gate (Zain, Dec 15 2026): no scaled, one-shot AI posts.

Fails a post that:
  (sections may open with a list, table or box; a long paragraph or an H3 first fails)
  - uses common AI giveaway phrases
  - cites fewer than 3 primary sources (.gov, IRS, FASB/AICPA, Intuit)
  - has an H2 section that doesn't open with a short direct answer (<p> of 70 words or fewer)
  - overlaps an older post's topic too closely (keyword cannibalization)
  - has no factsAsOf date
  - has an "updated" date (from 2027-01-01) newer than its factsAsOf (date-only refresh)
Also fails the batch if more than 1 post is dated the same day or more than 4 fall in any 7 days, or (from Jan 2, 2027) posts sit on back-to-back days.
Usage: python3 tools/check_posts.py [--since YYYY-MM-DD]   (default: last 21 days)
"""
import datetime, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS = ROOT / "content" / "posts"
TELLS = [r"\bdelve", r"fast-paced", r"navigat\w* the complex", r"in today's (world|landscape|digital|economy)",
         r"it's not just", r"game[- ]changer", r"\bunlock(s|ing)? the", r"\btapestry", r"\bseamless(ly)?\b",
         r"\brobust\b", r"\bleverag(e|ing)\b", r"ever-(changing|evolving)", r"\bin conclusion\b",
         r"whether you're a .{0,40} or ", r"\bembark", r"\bcrucial to note", r"it's worth noting"]
PRIMARY = re.compile(r"\.gov\b|irs\.|fasb\.org|aicpa|intuit\.com|quickbooks\.intuit")
STOP = set("the a an and or for of to in on with your you is are how what when do does vs 2026 2027 guide taxes tax".split())


def load(p):
    s = p.read_text()
    m = re.search(r"<!--meta\s*(\{.*?\})\s*-->", s, re.S)
    return json.loads(m.group(1)), s[m.end():]


def kw(meta):
    words = re.findall(r"[a-z0-9]+", (meta.get("slug", "") + " " + " ".join(meta.get("keywords", [])[:4])).lower())
    return {w for w in words if w not in STOP and len(w) > 2}


def main():
    since = (datetime.date.today() - datetime.timedelta(days=21)).isoformat()
    if "--since" in sys.argv:
        since = sys.argv[sys.argv.index("--since") + 1]
    posts = [(p, *load(p)) for p in sorted(POSTS.glob("*.html"))]
    errs = []
    for p, m, body in posts:
        if m.get("status") == "draft" or m.get("date", "") < since:
            continue
        name = m.get("slug", p.stem)
        text = re.sub(r"<[^>]+>", " ", body)
        for t in TELLS:
            hit = re.search(t, text, re.I)
            if hit:
                errs.append(f"{name}: AI giveaway phrase \"{hit.group(0)}\"")
        n = sum(1 for s in m.get("sources", []) if PRIMARY.search(s.get("url", "")))
        if n < 3:
            errs.append(f"{name}: only {n} primary sources (need 3+)")
        if not m.get("factsAsOf"):
            errs.append(f"{name}: no factsAsOf date")
        for h, nxt in re.findall(r"<h2[^>]*>(.*?)</h2>\s*(<\w+[^>]*>.*?</\w+>)", body, re.S):
            if re.sub(r"<[^>]+>", "", h).strip().lower() in ("faqs", "executive summary", "sources"):
                continue
            long_p = nxt.startswith("<p") and len(re.sub(r"<[^>]+>", " ", nxt).split()) > 70
            if long_p or nxt.startswith("<h3"):
                errs.append(f"{name}: section \"{re.sub('<[^>]+>', '', h).strip()[:50]}\" should open with a short direct answer")
        mine = kw(m)
        for q, m2, _ in posts:
            if q == p or m2.get("date", "") >= m.get("date", ""):
                continue
            other = kw(m2)
            if mine and other and len(mine & other) / len(mine | other) >= 0.6:
                errs.append(f"{name}: overlaps older post {m2.get('slug')} (update that one instead)")
    # Publishing pace (Zain, Dec 20 2026, after the "Google banned my Claude SEO site" reel):
    # no bulk publishing. Max 1 post a day and 4 in any 7 days, with a day between posts (Zain, Nov 6 and Jan 1).
    live = sorted(datetime.date.fromisoformat(m["date"][:10]) for _, m, _ in posts
                  if m.get("status") != "draft" and m.get("date", "") >= since)
    for d in sorted(set(live)):
        if live.count(d) > 1:
            errs.append(f"pace: {live.count(d)} posts dated {d} (max 1 a day)")
        week = sum(1 for x in live if 0 <= (x - d).days < 7)
        last = d + datetime.timedelta(days=6)
        if week > (4 if last >= datetime.date(2027, 1, 4) else 5):
            errs.append(f"pace: {week} posts in the 7 days from {d} (max 4)")
        if d >= datetime.date(2027, 1, 2) and d - datetime.timedelta(days=1) in live:
            errs.append(f"pace: posts on {d - datetime.timedelta(days=1)} and {d} (leave a day between posts)")
    # Date-only refresh (reel idea Jan 1 2027, edward.builds "scaled content"): Google is hitting sites that
    # bump "updated"/"2027" without re-checking the content. An "updated" date newer than factsAsOf means the
    # post says it was updated but its facts were not re-read that day. Fails for updates from 2027-01-01 on;
    # older ones are listed as WARN so the owner re-reads the facts (never just re-stamp factsAsOf).
    for p, m, _ in posts:
        u, f = m.get("updated", "")[:10], m.get("factsAsOf", "")[:10]
        if m.get("status") == "draft" or not u or not f or u <= f:
            continue
        msg = f"{m.get('slug', p.stem)}: updated {u} but factsAsOf {f} (re-read the facts, then set factsAsOf)"
        if u >= "2027-01-01":
            errs.append(msg)
        else:
            print("WARN", msg)
    for e in errs:
        print("FAIL", e)
    print(f"check_posts: {len(errs)} issue(s) in posts since {since}")
    sys.exit(1 if errs else 0)


if __name__ == "__main__":
    main()
