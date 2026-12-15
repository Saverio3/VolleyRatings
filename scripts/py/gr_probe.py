"""Probe a Data Project team-detail page to learn roster + stats structure."""
import re, requests
from bs4 import BeautifulSoup

BASE = "https://eope-web.dataproject.com"
HEAD = {"User-Agent": "Mozilla/5.0 (VolleyRatingsBot)"}

def get(url):
    r = requests.get(url, headers=HEAD, timeout=30); return r

for tid in [111]:
    url = f"{BASE}/CompetitionTeamDetails.aspx?TeamID={tid}&ID=19"
    print(f"\n==== TEAM {tid}: {url}")
    r = get(url); print("status", r.status_code, "len", len(r.text))
    soup = BeautifulSoup(r.text, "html.parser")
    # all links with params
    pats = set(re.sub(r"=\d+", "=N", a["href"]) for a in soup.find_all("a", href=True) if re.search(r"Player|Detail|Stat", a["href"], re.I))
    print("links:", sorted(pats)[:12])
    tables = soup.find_all("table")
    print("tables:", len(tables))
    for i, t in enumerate(tables):
        rows = t.find_all("tr")
        if len(rows) < 2: continue
        hdr = [c.get_text(" ", strip=True) for c in rows[0].find_all(["th","td"])]
        if not any(h for h in hdr): hdr = [c.get_text(" ", strip=True) for c in rows[1].find_all(["th","td"])]
        print(f"  table[{i}] rows={len(rows)} cols={len(hdr)} headers={hdr}")
        for rr in rows[1:4]:
            print("     ", [c.get_text(" ", strip=True) for c in rr.find_all(["td","th"])])
    # player name divs / roster blocks
    for cls in ["PlayerName","RosterRow","player","DivGiocatore","NomeGiocatore","role","Nazionalita"]:
        els = soup.find_all(class_=re.compile(cls, re.I))
        if els: print(f"  class~{cls}: {len(els)} e.g. '{els[0].get_text(' ',strip=True)[:50]}'")
    # dump a slice of HTML around the first PlayerName to learn structure
    pn = soup.find(class_=re.compile("PlayerName", re.I))
    if pn:
        print("  -- HTML around first PlayerName --")
        print(str(pn.parent)[:1200])
print("\nDONE")
