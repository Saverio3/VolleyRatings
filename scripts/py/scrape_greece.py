"""
Greek Volley League Women 2026-27 (Data Project ID=19) → Supabase.
Scrapes ranking pages (attack/points/aces), maps players to clubs via team-logo id,
computes an aggregate kill-rate rating, and upserts via PostgREST. Prints counts only.
"""
import os, re, sys, math, unicodedata, requests
from bs4 import BeautifulSoup

BASE = "https://eope-web.dataproject.com"
CID = 19
SEASON = "2026-27"
STRENGTH = 0.9
MIN_ATT = 25
HEAD = {"User-Agent": "Mozilla/5.0 (VolleyRatingsBot)"}

SUPA_URL = os.environ.get("SUPABASE_URL") or "https://vrosepjopwqgfnpefkki.supabase.co"
KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_SERVICE_KEY")
if not KEY: sys.exit("Missing SUPABASE_SERVICE_ROLE_KEY")

TEAMS = {  # team-logo id -> club name (from Data Project)
 "111":"A.E.K.","112":"A.O. Markopoulou Revoil","113":"A.O. Thiras","114":"A.S. Aris",
 "122":"A.S. Elpis","115":"A.S.P. Thetis","116":"O.F.A. Apollonios","117":"Olympiacos S.F.P.",
 "118":"P.A.O.K.","119":"Panathinaikos A.O.","120":"Panionios Betsson","121":"Z.A.O.N.",
}

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii","ignore").decode()
    return re.sub(r"[^a-z0-9]+","-", s.lower()).strip("-")
def norm(name): return re.sub(r"\s+"," ", name.strip()).upper()

sess = requests.Session(); sess.headers.update(HEAD)

def extract_rows(soup):
    out = []
    for nm in soup.select("span.Ranking_PlayerName"):
        row = nm
        for _ in range(6):
            row = row.parent
            if row and "TeamLogo_" in str(row): break
        if not row: continue
        name = nm.get_text(" ", strip=True)
        tm = re.search(r"TeamLogo_(\d+)\.jpg", str(row))
        team = tm.group(1) if tm else None
        num = row.select_one("span.Ranking_PlayerNumber")
        number = re.sub(r"\D","", num.get_text()) if num else None
        pd = row.select_one("span.Ranking_PlayerData")
        value = frac = None
        if pd:
            det = pd.select_one("span.Ranking_PlayerDataDetails")
            frac = det.get_text(strip=True) if det else None
            first = pd.find("span")
            value = first.get_text(strip=True) if first else None
        out.append({"name": name, "team": team, "number": number, "value": value, "frac": frac})
    return out

def hidden(soup):
    return {i.get("name"): i.get("value","") for i in soup.select("input[type=hidden]") if i.get("name")}

def fetch_all(rt):
    """Paginate a ranking via ASP.NET postback; return list of row dicts (deduped by name+team)."""
    url = f"{BASE}/BestPlayerRankingComplete.aspx?ID={CID}&rt={rt}"
    soup = BeautifulSoup(sess.get(url, timeout=40).text, "html.parser")
    seen, rows, page = set(), [], 1
    while True:
        for r in extract_rows(soup):
            k = (r["team"], norm(r["name"]))
            if k not in seen:
                seen.add(k); rows.append(r)
        # find pager link whose visible text == next page number
        nxt = None
        for a in soup.select("div.RadDataPager a[href*='__doPostBack']"):
            if a.get_text(strip=True) == str(page+1) and "RDP2" in a["href"]:
                nxt = a; break
        if not nxt or page > 40: break
        tgt = re.search(r"__doPostBack\('([^']+)'", nxt["href"]).group(1)
        data = hidden(soup); data["__EVENTTARGET"] = tgt; data["__EVENTARGUMENT"] = ""
        soup = BeautifulSoup(sess.post(url, data=data, timeout=40).text, "html.parser")
        page += 1
    return rows

# ---- scrape ----
attack = fetch_all(8)   # excellent %: frac = kills/attempts
points = fetch_all(4)   # total points
aces   = fetch_all(5)   # aces
print(f"scraped: attack={len(attack)} points={len(points)} aces={len(aces)}")

players = {}  # (team,name) -> record
def rec(team, name):
    k = (team, norm(name))
    return players.setdefault(k, {"team": team, "name": name, "kills":0,"attempts":0,"points":0,"aces":0})
for r in attack:
    if not r["team"] or not r["frac"]: continue
    m = re.search(r"\(?(\d+)\s*/\s*(\d+)\)?", r["frac"])
    if m: p = rec(r["team"], r["name"]); p["kills"]=int(m.group(1)); p["attempts"]=int(m.group(2))
for r in points:
    if r["team"] and r["value"] and r["value"].isdigit(): rec(r["team"], r["name"])["points"]=int(r["value"])
for r in aces:
    if r["team"] and r["value"] and r["value"].isdigit(): rec(r["team"], r["name"])["aces"]=int(r["value"])

recs = list(players.values())
print(f"unique players: {len(recs)}")

# ---- ratings (aggregate kill-rate + shrinkage + strength) ----
rated = [p for p in recs if p["attempts"] >= MIN_ATT]
if rated:
    tot_k = sum(p["kills"] for p in rated); tot_a = sum(p["attempts"] for p in rated)
    m = tot_k/tot_a if tot_a else 0.3; C = 40
    for p in rated:
        shr = (p["kills"] + m*C)/(p["attempts"] + C)
        p["skill"] = shr * STRENGTH
    sk = [p["skill"] for p in rated]; mean = sum(sk)/len(sk)
    sd = (sum((x-mean)**2 for x in sk)/len(sk))**0.5 or 1e-9
    order = sorted(rated, key=lambda p:p["skill"])
    for i,p in enumerate(order):
        z = (p["skill"]-mean)/sd
        p["rating"] = max(1, min(99, round(50+15*z, 1)))
        band = max(2, min(12, round(14/math.sqrt(p["attempts"]/25), 1)))
        p["low"] = max(1, round(p["rating"]-band,1)); p["high"] = min(99, round(p["rating"]+band,1))
        p["pct"] = round((i+1)/len(order)*100)
print(f"rated players: {len(rated)}")

# ---- load via PostgREST ----
def up(table, rows, on_conflict, rep=True):
    if not rows: return []
    h = {"apikey":KEY,"Authorization":f"Bearer {KEY}","Content-Type":"application/json",
         "Prefer":"resolution=merge-duplicates"+(",return=representation" if rep else "")}
    out=[]
    for i in range(0,len(rows),500):
        r = requests.post(f"{SUPA_URL}/rest/v1/{table}?on_conflict={on_conflict}", json=rows[i:i+500], headers=h, timeout=60)
        if r.status_code >= 300: sys.exit(f"{table} upsert failed {r.status_code}: {r.text[:300]}")
        if rep: out += r.json()
    return out

league = up("leagues", [{"slug":"gr-a1-women","name":"Volley League (Women)","country":"GR",
             "gender":"women","tier":1,"strength_coefficient":STRENGTH}], "slug")
lid = league[0]["id"]

club_rows = [{"slug":slug(n),"name":n,"country":"GR","league_id":lid} for n in TEAMS.values()]
clubs = up("clubs", club_rows, "slug")
club_by_slug = {c["slug"]:c["id"] for c in clubs}
team_to_club = {tid: club_by_slug[slug(name)] for tid,name in TEAMS.items()}

def pslug(p): return f"{slug(p['name'])}-{slug(TEAMS[p['team']])}"
player_rows = [{"slug":pslug(p),"full_name":p["name"].title(),"nationality":None,
                "current_club_id":team_to_club.get(p["team"])} for p in recs if p["team"] in TEAMS]
pl = up("players", player_rows, "slug")
pid_by_slug = {p["slug"]:p["id"] for p in pl}

season_rows=[]; rating_rows=[]
for p in recs:
    if p["team"] not in TEAMS: continue
    pid = pid_by_slug.get(pslug(p));
    if not pid: continue
    season_rows.append({"player_id":pid,"league_id":lid,"club_id":team_to_club[p["team"]],"season":SEASON,
        "attempts":p["attempts"],"kills":p["kills"],"attack_errors":0,"blocks":0,"digs":0,
        "aces":p["aces"],"serve_errors":0,"receptions":0,"points":p.get("points",0)})
    if "rating" in p:
        rating_rows.append({"player_id":pid,"season":SEASON,"rating":p["rating"],"rating_low":p["low"],
            "rating_high":p["high"],"percentile":p["pct"],"role":None,"potential":None,"method_version":"gr-v1-agg"})
up("player_seasons", season_rows, "player_id,league_id,season", rep=False)
up("ratings", rating_rows, "player_id,season", rep=False)
print(f"LOADED: clubs={len(clubs)} players={len(pl)} seasons={len(season_rows)} ratings={len(rating_rows)}")
