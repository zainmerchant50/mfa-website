#!/usr/bin/env python3
"""New-page pace gate (Zain, Dec 28 2026: "always pace the publishing of pages").

Fails when this change adds a new page (anything outside /blog/) and that makes
more than 1 new page today or more than 3 in 7 days. Blog posts: check_posts.py.
Google has no published speed limit; the real test is whether each page is useful
(scaled content abuse policy). This keeps each page researched, linked and measured.
"""
import datetime, re, subprocess, sys
MAX_DAY, MAX_WEEK = 1, 3
PAGE = re.compile(r"^site/(?!blog/|hub/).+/index\.html$")
run = lambda *a: subprocess.run(["git", *a], capture_output=True, text=True, check=True).stdout
new = {f for f in run("ls-files", "--others", "--exclude-standard", "site").split("\n") if PAGE.match(f)}
new |= {f for f in run("diff", "--cached", "--name-only", "--diff-filter=A").split("\n") if PAGE.match(f)}
today = datetime.date.today()
seen = {}
day = None
for line in run("log", "--since=8 days ago", "--diff-filter=A", "--name-only", "--format=@%as").split("\n"):
    if line.startswith("@"):
        day = datetime.date.fromisoformat(line[1:])
    elif PAGE.match(line):
        seen[line] = day
week = [f for f, d in seen.items() if (today - d).days < 7]
now = [f for f, d in seen.items() if d == today]
print(f"check_pace: {len(week)} page(s) added in the last 7 days, {len(new)} new in this change")
if new and (len(now) + len(new) > MAX_DAY or len(week) + len(new) > MAX_WEEK):
    print(f"FAIL pace: max {MAX_DAY} new page a day and {MAX_WEEK} in 7 days. Hold: " + ", ".join(sorted(new)))
    sys.exit(1)
