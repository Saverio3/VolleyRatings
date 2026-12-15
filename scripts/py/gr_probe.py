"""Diagnostic probe for the Greek Volley League Women (Data Project, ID=19).
Prints page structure so we can build the real scraper from facts, not guesses."""
import re, sys, requests
from bs4 import BeautifulSoup

BASE = "https://eope-web.dataproject.com"
ID = 19
HEAD = {"User-Agent": "Mozilla/5.0 (VolleyRatingsBot)"}

URLS = {
    "players": f"{BASE}/CompetitionPlayerSearch.aspx?ID={ID}",
    "teams": f"{BASE}/CompetitionTeamSearch.aspx?ID={ID}",
    "rank_attack": f"{BASE}/BestPlayerRankingComplete.aspx?ID={ID}&rt=8",
    "rank_scorer": f"{BASE}/BestPlayerRankingComplete.aspx?ID={ID}&rt=4",
}

def probe(name, url):
    print(f"\n{'='*60}\n{name}: {url}")
    try:
        r = requests.get(url, headers=HEAD, timeout=30)
        print("status", r.status_code, "len", len(r.text))
    except Exception as e:
        print("FETCH ERROR", e); return
    soup = BeautifulSoup(r.text, "html.parser")
    print("title:", (soup.title.string or "").strip() if soup.title else None)
    # unique href patterns that look like detail links
    hrefs = set()
    for a in soup.find_all("a", href=True):
        h = a["href"]
        if re.search(r"(Player|Team|Detail|Stat|Roster)", h, re.I):
            hrefs.add(re.sub(r"=\d+", "=N", h))
    print("link patterns:", sorted(hrefs)[:15])
    # tables
    tables = soup.find_all("table")
    print("tables:", len(tables))
    for i, t in enumerate(tables[:6]):
        rows = t.find_all("tr")
        if len(rows) < 2: continue
        hdr = [c.get_text(" ", strip=True) for c in rows[0].find_all(["th", "td"])]
        print(f"  table[{i}] rows={len(rows)} headers={hdr[:30]}")
        for r2 in rows[1:3]:
            cells = [c.get_text(" ", strip=True) for c in r2.find_all(["td", "th"])]
            print("     row:", cells[:30])
    # player-name-ish divs (Data Project often uses divs not tables)
    for cls in ["PlayerName", "player", "RankingRow", "DivNomeGiocatore", "PlayerRow"]:
        els = soup.find_all(class_=re.compile(cls, re.I))
        if els:
            print(f"  class~{cls}: {len(els)} e.g. {els[0].get_text(' ', strip=True)[:60]}")

for name, url in URLS.items():
    probe(name, url)
print("\nDONE")
