"""
Volleyball World national-team competition scraper + loader.

Pulls FIVB national-team events (VNL, World Championships, Olympic Games) — men + women,
all stat categories incl. diggers + receivers (liberos) — from the public Volleyball World
tRPC leaderboard API, and upserts them into the VolleyRatings Supabase DB.

Runs on GitHub Actions (open network). The build sandbox cannot reach volleyballworld.com.

Modes:
  python vw_nt.py --discover     resolve each competition's men/women tournamentNo and print a map (no DB writes)
  python vw_nt.py --load         scrape every competition in TN_MAP and upsert to Supabase

Env (load mode): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
"""
import argparse, json, os, re, sys, time, unicodedata
from urllib.parse import quote
import requests

BASE = "https://en.volleyballworld.com"
API = "https://www.volleyballworld.com/backend-api/api/trpc/competitionPlayerStatLeaderboard"
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36")
H = {"User-Agent": UA, "Accept": "application/json,text/html"}

CATEGORIES = ["best-scorers", "best-attackers", "best-blockers",
              "best-servers", "best-receivers", "best-diggers", "best-setters"]

# ─── Target competitions ────────────────────────────────────────────────────
# key, slug, year (None = current/no-year path), strength_coefficient (elite national-team play)
COMPS = [
    ("vnl-2025", "volleyball-nations-league", "2025", 0.98),
    ("vnl-2024", "volleyball-nations-league", "2024", 0.98),
    ("vnl-2023", "volleyball-nations-league", "2023", 0.98),
    ("vnl-2022", "volleyball-nations-league", "2022", 0.98),
    ("vnl-2021", "volleyball-nations-league", "2021", 0.98),
    ("wch-2025-m", "men-world-championship", "2025", 1.00),
    ("wch-2025-w", "women-world-championship", "2025", 1.00),
    ("wch-2022-m", "men-world-championship", "2022", 1.00),
    ("wch-2022-w", "women-world-championship", "2022", 1.00),
    ("wch-2018-m", "men-world-championship", "2018", 1.00),
    ("wch-2018-w", "women-world-championship", "2018", 1.00),
    ("og-2024", "volleyball-olympic-games-paris-2024", None, 1.00),
    ("og-2020", "volleyball-olympic-games-tokyo-2020", None, 1.00),
    # --- expansion candidates (discover resolves what exists; 404s fast-skip) ---
    ("vnl-2019", "volleyball-nations-league", "2019", 0.98),
    ("vnl-2018", "volleyball-nations-league", "2018", 0.98),
    ("wch-2014-m", "men-world-championship", "2014", 1.00),
    ("wch-2014-w", "women-world-championship", "2014", 1.00),
    ("wcup-2019-m", "men-world-cup", "2019", 1.00),
    ("wcup-2019-w", "women-world-cup", "2019", 1.00),
    ("chal-2024-m", "men-challenger-cup", "2024", 0.95),
    ("chal-2024-w", "women-challenger-cup", "2024", 0.95),
    # VW-hosted domestic leagues (current season) — big bio coverage
    ("it-superlega", "superlega", None, 1.15),
    ("it-a1-women", "legavolley-femminile-a1", None, 1.15),
]
# Single-gender league slugs that aren't prefixed men-/women-
LEAGUE_GENDER = {"superlega": ["men"], "legavolley-femminile-a1": ["women"]}

def genders_for(slug):
    if slug in LEAGUE_GENDER:
        return LEAGUE_GENDER[slug]
    if slug.startswith("men-"):
        return ["men"]
    if slug.startswith("women-"):
        return ["women"]
    return ["men", "women"]

# Resolved via --discover (men = lower id, women = men+1; verified via API).
TN_MAP = {
    "vnl-2025": {"men": 1542, "women": 1543},
    "vnl-2024": {"men": 1439, "women": 1440},
    "vnl-2023": {"men": 1344, "women": 1345},
    "vnl-2022": {"men": 1257, "women": 1258},
    "vnl-2021": {"men": 1216, "women": 1217},
    "wch-2025-m": {"men": 1520}, "wch-2025-w": {"women": 1521},
    "wch-2022-m": {"men": 1205}, "wch-2022-w": {"women": 1206},
    "wch-2018-m": {"men": 1028}, "wch-2018-w": {"women": 1029},
    "vnl-2019": {"men": 1122, "women": 1123},
    "vnl-2018": {"men": 1082, "women": 1083},
    "wch-2014-m": {"men": 769}, "wch-2014-w": {"women": 770},
    "it-superlega": {"men": 1798}, "it-a1-women": {"women": 1634},
}

# Human-readable league names
LEAGUE_NAMES = {
    "volleyball-nations-league": "FIVB Volleyball Nations League",
    "men-world-championship": "FIVB World Championship",
    "women-world-championship": "FIVB World Championship",
    "volleyball-olympic-games-paris-2024": "Olympic Games",
    "volleyball-olympic-games-tokyo-2020": "Olympic Games",
}


def get(url, as_json=False, tries=4):
    last = None
    for i in range(tries):
        try:
            r = requests.get(url, headers=H, timeout=40)
            if r.ok:
                return r.json() if as_json else r.text
            last = f"HTTP {r.status_code}"
            # Don't retry client errors (404 for a non-existent page variant, etc.)
            if 400 <= r.status_code < 500 and r.status_code != 429:
                return None
        except Exception as e:
            last = str(e)
        time.sleep(1.5 * (i + 1))
    print(f"    ! give up {url} ({last})", file=sys.stderr)
    return None


def comp_base(slug, year):
    return f"{BASE}/volleyball/competitions/{slug}" + (f"/{year}" if year else "")


def _walk_find(obj, key, out):
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == key and isinstance(v, (int, str)) and str(v).isdigit():
                out.append(int(v))
            _walk_find(v, key, out)
    elif isinstance(obj, list):
        for v in obj:
            _walk_find(v, key, out)


def _next_data(html):
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    if not m:
        return None
    try:
        return json.loads(m.group(1))
    except Exception:
        return None


TN_RE = re.compile(r'tournamentNo\\?"?\s*:\s*(\d+)')


def id_counts(slug, year, gender):
    """Count tournamentNo occurrences on a competition+gender player-statistics page."""
    cb = comp_base(slug, year)
    counts = {}
    for url in (f"{cb}/player-statistics/{gender}", f"{cb}/statistics/{gender}", f"{cb}/player-statistics", f"{cb}/statistics"):
        html = get(url)
        if not html:
            continue
        for n in TN_RE.findall(html):
            counts[int(n)] = counts.get(int(n), 0) + 1
        if counts:
            break
    return counts


def pick_diff(self_c, other_c):
    """The id most characteristic of this gender (highest self-minus-other, then highest self)."""
    if not self_c:
        return None
    return max(self_c, key=lambda k: (self_c[k] - other_c.get(k, 0), self_c[k]))


def probe():
    """Diagnostic: can the runner see the HTML, and where is the id?"""
    url = "https://www.volleyballworld.com/volleyball/competitions/volleyball-nations-league/2025/player-statistics/men"
    try:
        r = requests.get(url, headers=H, timeout=40, allow_redirects=True)
        print(f"status={r.status_code} final_url={r.url} len={len(r.text)}")
        t = r.text
        print(f"has __NEXT_DATA__: {'__NEXT_DATA__' in t}")
        print(f"has 'tournamentNo': {'tournamentNo' in t}")
        print(f"has 'indoor/': {'competitions/indoor/' in t}")
        print(f"has cloudflare/challenge markers: {('cf-challenge' in t.lower()) or ('just a moment' in t.lower()) or ('cloudflare' in t.lower())}")
        nd = _next_data(t)
        if nd:
            found = []
            _walk_find(nd, "tournamentNo", found)
            print(f"__NEXT_DATA__ tournamentNo values: {sorted(set(found))}")
        else:
            print("no __NEXT_DATA__ parsed")
        for m in re.findall(r'.{30}tournamentNo.{30}', t)[:5]:
            print("  ctx:", m)
    except Exception as e:
        print("probe error:", e)


def fetch_leaderboard(tn, category):
    rows, cursor = [], None
    for _ in range(40):  # safety cap
        payload = {"discipline": "volleyball", "tournamentNo": tn,
                   "category": category, "direction": "forward"}
        if cursor is not None:
            payload["cursor"] = cursor
        url = f"{API}?input={quote(json.dumps(payload, separators=(',', ':')))}"
        data = get(url, as_json=True)
        if not data:
            break
        d = (data.get("result") or {}).get("data") or {}
        page = d.get("rows") or []
        rows.extend(page)
        cursor = d.get("nextCursor")
        if cursor is None or not page:
            break
        time.sleep(0.3)
    return rows


def slugify(last, first, gender):
    s = f"{last}-{first}-{gender}".lower()
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return re.sub(r"-+", "-", s)


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def scrape_comp(tn, gender):
    """Return {player_slug: row_dict} merged across all stat categories."""
    players = {}
    for cat in CATEGORIES:
        for r in fetch_leaderboard(tn, cat):
            p = r.get("player") or {}
            first, last = (p.get("firstName") or "").strip(), (p.get("lastName") or "").strip()
            if not (first or last):
                continue
            slug = slugify(last, first, gender)
            team = r.get("team") or {}
            m = r.get("metrics") or {}
            pr = players.setdefault(slug, {
                "slug": slug,
                "full_name": f"{last} {first}".strip(),
                "nationality": r.get("countryName") or team.get("name"),
                "country_code": team.get("code"),
                "team_name": team.get("name"),
                "matches": 0, "raw": {},
            })
            pr["matches"] = max(pr["matches"], int(r.get("matchesPlayed") or 0))
            pr["raw"][cat] = m
            def g(*keys):
                for k in keys:
                    if k in m and m[k] is not None:
                        return num(m[k])
                return None
            if cat == "best-scorers":
                pr["points"] = g("points", "total")
            elif cat == "best-attackers":
                pr["kills"] = g("success", "successful", "kills", "points")
                pr["attempts"] = g("attempts", "total")
                sp = g("successPercentage")
                pr["hit_pct"] = round(sp / 100, 4) if sp is not None else None
                pr["attack_errors"] = g("errors")
            elif cat == "best-blockers":
                pr["blocks"] = g("points", "kills", "blocks", "success", "total")
            elif cat == "best-servers":
                pr["aces"] = g("points", "aces", "success")
                pr["serve_errors"] = g("errors")
            elif cat == "best-receivers":
                pr["receptions"] = g("attempts", "total", "receptions")
                sp = g("successPercentage")
                pr["reception_pos"] = round(sp / 100, 4) if sp is not None else None
            elif cat == "best-diggers":
                pr["digs"] = g("digs", "success", "total")
        time.sleep(0.2)
    return players


# ─── Supabase upsert helpers ────────────────────────────────────────────────
def sb_env():
    url = (os.environ.get("SUPABASE_URL") or "https://vrosepjopwqgfnpefkki.supabase.co").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not key:
        print("SUPABASE_SERVICE_ROLE_KEY missing", file=sys.stderr)
        sys.exit(1)
    return url, key


def sb_upsert(url, key, table, rows, on_conflict, return_rep=True):
    if not rows:
        return []
    out = []
    hdr = {"apikey": key, "Authorization": f"Bearer {key}",
           "Content-Type": "application/json",
           "Prefer": "resolution=merge-duplicates" + (",return=representation" if return_rep else ",return=minimal")}
    for i in range(0, len(rows), 500):
        chunk = rows[i:i + 500]
        r = requests.post(f"{url}/rest/v1/{table}?on_conflict={on_conflict}",
                          headers=hdr, data=json.dumps(chunk), timeout=90)
        if not r.ok:
            print(f"  ! upsert {table} failed {r.status_code}: {r.text[:300]}", file=sys.stderr)
            r.raise_for_status()
        if return_rep:
            out.extend(r.json())
    return out


def load():
    url, key = sb_env()
    total_rows = 0
    for key_, slug, year, strength in COMPS:
        gmap = TN_MAP.get(key_, {})
        for gender in genders_for(slug):
            tn = gmap.get(gender)
            if not tn:
                print(f"[skip] {key_}/{gender}: no tournamentNo in TN_MAP")
                continue
            lslug = f"nt-{key_}-{gender}" if slug.startswith(("men-", "women-")) is False else f"nt-{key_}"
            lname = f"{LEAGUE_NAMES.get(slug, slug)} — {gender.title()}" + (f" {year}" if year else "")
            season = year or re.search(r"(\d{4})", slug).group(1)
            print(f"[load] {key_}/{gender} tn={tn} season={season} …", flush=True)

            league = sb_upsert(url, key, "leagues",
                               [{"slug": lslug, "name": LEAGUE_NAMES.get(slug, slug) + f" — {gender.title()}",
                                 "country": "INT", "gender": gender, "tier": 0,
                                 "strength_coefficient": strength}],
                               "slug")
            league_id = league[0]["id"]

            players = scrape_comp(tn, gender)
            if not players:
                print(f"    (no rows)")
                continue

            # upsert players
            prows = [{"slug": p["slug"], "full_name": p["full_name"],
                      "nationality": p.get("nationality")} for p in players.values()]
            pres = sb_upsert(url, key, "players", prows, "slug")
            pid = {r["slug"]: r["id"] for r in pres}

            # upsert national-team "clubs" (shared per country+gender)
            clubs = {}
            for p in players.values():
                code = (p.get("country_code") or "").lower() or slugify(p.get("team_name") or "nt", "", gender)
                cslug = f"nt-{code}-{gender}"
                clubs[cslug] = {"slug": cslug, "name": p.get("team_name") or (p.get("nationality") or "National Team"),
                                "country": (p.get("country_code") or "")[:3] or None}
                p["_cslug"] = cslug
            cres = sb_upsert(url, key, "clubs", list(clubs.values()), "slug")
            cid = {r["slug"]: r["id"] for r in cres}

            # build player_seasons
            ps = []
            for p in players.values():
                if p["slug"] not in pid:
                    continue
                ps.append({
                    "player_id": pid[p["slug"]], "league_id": league_id,
                    "club_id": cid.get(p.get("_cslug")), "season": season,
                    "competition": str(tn), "matches": p.get("matches") or None,
                    "kills": int(p["kills"]) if p.get("kills") is not None else None,
                    "attempts": int(p["attempts"]) if p.get("attempts") is not None else None,
                    "attack_errors": int(p["attack_errors"]) if p.get("attack_errors") is not None else None,
                    "hit_pct": p.get("hit_pct"),
                    "blocks": int(p["blocks"]) if p.get("blocks") is not None else None,
                    "aces": int(p["aces"]) if p.get("aces") is not None else None,
                    "serve_errors": int(p["serve_errors"]) if p.get("serve_errors") is not None else None,
                    "digs": int(p["digs"]) if p.get("digs") is not None else None,
                    "receptions": int(p["receptions"]) if p.get("receptions") is not None else None,
                    "reception_pos": p.get("reception_pos"),
                    "points": p.get("points"),
                    "raw": p.get("raw"),
                })
            sb_upsert(url, key, "player_seasons", ps,
                      "player_id,league_id,season", return_rep=False)
            total_rows += len(ps)
            print(f"    ✓ {len(ps)} player-seasons "
                  f"(digs>0: {sum(1 for x in ps if x.get('digs'))}, "
                  f"recep>0: {sum(1 for x in ps if x.get('reception_pos'))})")
    print(f"\nDONE — {total_rows} national-team player-seasons upserted.")


def discover():
    out = {}
    for key_, slug, year, strength in COMPS:
        gs = genders_for(slug)
        counts = {g: id_counts(slug, year, g) for g in gs}
        res = {}
        if len(gs) == 2:
            res["men"] = pick_diff(counts["men"], counts["women"])
            res["women"] = pick_diff(counts["women"], counts["men"])
        else:
            g = gs[0]
            res[g] = (max(counts[g], key=counts[g].get) if counts[g] else None)
        out[key_] = res
        for g in gs:
            top = dict(sorted(counts[g].items(), key=lambda x: -x[1])[:6])
            print(f"{key_:12} {g:6} -> tn={res[g]}   counts={top}")
    print("\nTN_MAP = " + json.dumps(out, indent=2))


def extract_bio(html):
    txt = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html))  # stripped visible text
    dob = None
    m = re.search(r'(?:birthDate|dateOfBirth)\\?"?\s*:\s*\\?"?(\d{4}-\d{2}-\d{2})', html)
    if m:
        dob = m.group(1)
    if not dob:
        m = re.search(r'[Bb]irth\s*date\D{0,12}([0-3]\d)/([01]\d)/((?:19|20)\d{2})', txt) \
            or re.search(r'\b([0-3]\d)/([01]\d)/((?:19|20)\d{2})\b', txt)
        if m:
            dob = f"{m.group(3)}-{m.group(2)}-{m.group(1)}"
    h = None
    m = re.search(r'[Hh]eight\D{0,15}(1[5-9]\d|2[0-2]\d)\s*cm', txt) \
        or re.search(r'(?:height(?:Cm)?)\\?"?\s*:\s*\\?"?(1[5-9]\d|2[0-2]\d)', html) \
        or re.search(r'\b(1[5-9]\d|2[0-2]\d)\s*cm\b', txt)
    if m:
        h = int(m.group(1))
    if h and not (150 <= h <= 225):
        h = None
    if dob and not (1970 <= int(dob[:4]) <= 2012):
        dob = None
    return dob, h


def bio():
    """Scrape VW player bios (nationality + DOB + height) into vw_bio_staging."""
    url, key = sb_env()
    players = {}  # vw_no -> info
    for key_, slug, year, strength in COMPS:
        gmap = TN_MAP.get(key_, {})
        for gender in genders_for(slug):
            tn = gmap.get(gender)
            if not tn:
                continue
            print(f"[roster] {key_}/{gender} tn={tn}", flush=True)
            for cat in CATEGORIES:
                for r in fetch_leaderboard(tn, cat):
                    p = r.get("player") or {}
                    no = p.get("no")
                    if not no:
                        continue
                    team = r.get("team") or {}
                    players.setdefault(no, {
                        "first": (p.get("firstName") or "").strip(),
                        "last": (p.get("lastName") or "").strip(),
                        "nationality": r.get("countryName") or team.get("name"),
                        "gender": gender, "slug": slug, "year": year,
                    })
    print(f"{len(players)} distinct VW players; fetching bios…", flush=True)
    rows = []
    for i, (no, info) in enumerate(players.items(), 1):
        html = get(f"{comp_base(info['slug'], info['year'])}/players/{no}")
        dob, h = extract_bio(html) if html else (None, None)
        rows.append({
            "vw_player_no": no, "name": f"{info['last']} {info['first']}".strip(),
            "first_name": info["first"], "last_name": info["last"], "gender": info["gender"],
            "nationality": info["nationality"], "dob": dob, "height_cm": h, "position": None,
        })
        if i % 100 == 0:
            print(f"  {i}/{len(players)} (dob {sum(1 for x in rows if x['dob'])}, h {sum(1 for x in rows if x['height_cm'])})", flush=True)
        time.sleep(0.15)
    sb_upsert(url, key, "vw_bio_staging", rows, "vw_player_no", return_rep=False)
    print(f"\nupserted {len(rows)} · with dob {sum(1 for x in rows if x['dob'])} · with height {sum(1 for x in rows if x['height_cm'])} · with nat {sum(1 for x in rows if x['nationality'])}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--discover", action="store_true")
    ap.add_argument("--load", action="store_true")
    ap.add_argument("--probe", action="store_true")
    ap.add_argument("--bio", action="store_true")
    a = ap.parse_args()
    if a.probe:
        probe()
    elif a.discover:
        discover()
    elif a.load:
        load()
    elif a.bio:
        bio()
    else:
        print("pass --discover, --load or --bio")
