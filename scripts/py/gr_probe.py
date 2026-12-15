"""Dump the exact nested structure of roster blocks + ranking pager."""
import re, requests
from bs4 import BeautifulSoup
BASE = "https://eope-web.dataproject.com"
HEAD = {"User-Agent": "Mozilla/5.0 (VolleyRatingsBot)"}

# 1) team detail roster blocks
r = requests.get(f"{BASE}/CompetitionTeamDetails.aspx?TeamID=111&ID=19", headers=HEAD, timeout=30)
soup = BeautifulSoup(r.text, "html.parser")
print("=== TEAM DETAIL player-ish divs (non-empty) ===")
n = 0
for d in soup.find_all("div", class_=re.compile("player", re.I)):
    txt = d.get_text(" ", strip=True)
    if len(txt) > 3:
        print(f"\n[div class={d.get('class')}] text='{txt[:120]}'")
        print("  HTML:", re.sub(r"\s+"," ",str(d))[:600])
        n += 1
        if n >= 4: break
# also look for anchors to player stats pages within team detail
print("\n=== player links on team page ===")
for a in soup.find_all("a", href=True):
    if re.search(r"Player.*Detail|PlayerMatch|PlayerStat|GiocatoreDetail", a["href"], re.I):
        print(a["href"], "->", a.get_text(" ", strip=True)[:40])

# 2) ranking page: list ALL PlayerName + adjacent value, and show pager
print("\n=== RANKING rt=8 attack ===")
r2 = requests.get(f"{BASE}/BestPlayerRankingComplete.aspx?ID=19&rt=8", headers=HEAD, timeout=30)
s2 = BeautifulSoup(r2.text, "html.parser")
names = s2.find_all(class_=re.compile("PlayerName", re.I))
print("PlayerName count:", len(names))
for nm in names[:3]:
    row = nm.find_parent(["tr","div","li"])
    print("  ROW HTML:", re.sub(r"\s+"," ",str(row))[:500])
# pager
pager = s2.find(class_=re.compile("RadDataPager|Pager", re.I))
print("pager:", re.sub(r"\s+"," ",str(pager))[:300] if pager else None)
print("\nDONE")
