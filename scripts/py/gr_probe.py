"""Confirm team presence in ranking rows + pager mechanics + value format."""
import re, requests
from bs4 import BeautifulSoup
BASE = "https://eope-web.dataproject.com"
HEAD = {"User-Agent": "Mozilla/5.0 (VolleyRatingsBot)"}

r = requests.get(f"{BASE}/BestPlayerRankingComplete.aspx?ID=19&rt=8", headers=HEAD, timeout=30)
s = BeautifulSoup(r.text, "html.parser")

# full HTML of the first full ranking row (parent block containing name)
nm = s.find(class_=re.compile("Ranking_PlayerName", re.I))
block = nm
for _ in range(6):
    block = block.parent
    if block and re.search(r"team|logo|img", str(block), re.I): break
print("=== FULL ROW BLOCK ===")
print(re.sub(r"\s+"," ",str(block))[:2500])

# team logos / TeamID anywhere near rows
print("\n=== imgs with TeamLogo in whole page (first 6) ===")
for img in s.find_all("img", src=re.compile("TeamLogo|Team", re.I))[:6]:
    print(" ", img.get("src"), "| title=", img.get("title"), "| alt=", img.get("alt"))

# all PlayerData values (stat) for page 1
print("\n=== name : data (page1) ===")
for pn in s.find_all(class_=re.compile("Ranking_PlayerName", re.I)):
    row = pn.find_parent("div")
    while row and "flex" not in (row.get("style") or ""): row = row.parent
    pd = pn.find_parent().find_next(class_=re.compile("Ranking_PlayerData", re.I))
    print(" ", pn.get_text(strip=True), "::", (pd.get_text(" ",strip=True)[:40] if pd else None))

# pager page links (event targets)
print("\n=== pager targets ===")
for a in s.find_all("a", href=re.compile("__doPostBack.*RDP")):
    m = re.search(r"__doPostBack\('([^']+)'", a["href"])
    if m: print(" page", a.get_text(strip=True), "->", m.group(1))

# hidden form fields present?
for fid in ["__VIEWSTATE","__VIEWSTATEGENERATOR","__EVENTVALIDATION"]:
    el = s.find("input", id=fid)
    print(fid, "present" if el else "MISSING", (len(el.get("value","")) if el else 0))
print("DONE")
