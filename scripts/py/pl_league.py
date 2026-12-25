#!/usr/bin/env python3
"""Polish pro leagues → Supabase bio staging.

PlusLiga (men) and TauronLiga (women) publish player profiles with birth date,
height, weight and ATTACK JUMP REACH (zasięg) — reach being a field not available
from FIVB/VW. Facts only; senior pro leagues (no minors). Cross-checked on merge.

Profile URL (works with the nocookies suffix): {base}/players/id/{ID}/nocookies/1.html
Listing pages carry /players/id/{ID}/ links.

Modes:
  --discover  collect player IDs from the listing pages, print counts
  --bio       scrape each profile, parse fields, upsert to pl_bio_staging

Env (bio): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
Runs on GitHub runners (open network); the build sandbox cannot reach these sites.
"""
import sys, os, re, json, time
import requests

H = {"User-Agent": "Mozilla/5.0 (compatible; VolleyRatings/1.0)"}

# (domain, gender, season-listing URLs to harvest IDs from)
SITES = [
    ("www.plusliga.pl", "men"),
    ("www.tauronliga.pl", "women"),
]
# listing pages per site: current roster + recent seasons (tour ids fast-skip on 404)
def listing_urls(domain):
    urls = [f"https://{domain}/players/nocookies/1.html"]
    for tour in range(1, 40):  # season "tour" ids; non-existent ones 404 fast
        urls.append(f"https://{domain}/players/tour/{tour}/nocookies/1.html")
    return urls


def get(url, tries=3):
    last = None
    for i in range(tries):
        try:
            r = requests.get(url, headers=H, timeout=40, allow_redirects=True)
            if r.ok:
                return r.text
            last = f"HTTP {r.status_code}"
            if 400 <= r.status_code < 500 and r.status_code != 429:
                return None
        except Exception as e:
            last = str(e)
        time.sleep(1.2 * (i + 1))
    return None


def collect_ids(domain):
    return sorted(collect_players(domain).keys())


def collect_players(domain):
    """Map player id -> name, harvested from the listing anchors (static text;
    the profile <title> is JS-filled and empty in the raw HTML)."""
    out = {}
    for u in listing_urls(domain):
        html = get(u)
        if not html:
            continue
        # name lives in the player-photo <img alt="...">; fall back to the <h3> anchor text
        for m in re.finditer(r'href="/players/id/(\d+)/[^"]*"[^>]*class="player-box-photo">\s*<img[^>]*\balt="([^"]+)"', html, re.IGNORECASE):
            pid = int(m.group(1)); nm = re.sub(r"\s+", " ", m.group(2)).strip()
            if nm and 3 <= len(nm) <= 48:
                out[pid] = nm
        for m in re.finditer(r'<h3[^>]*>\s*<a href="/players/id/(\d+)/[^"]*"[^>]*>(.*?)</a>', html, re.DOTALL | re.IGNORECASE):
            pid = int(m.group(1)); nm = re.sub(r"\s+", " ", strip_tags(m.group(2))).strip()
            if pid not in out and nm and 3 <= len(nm) <= 48:
                out[pid] = nm
        for m in re.finditer(r"/players/id/(\d+)/", html):  # ensure every id present
            out.setdefault(int(m.group(1)), None)
    return out


def strip_tags(s):
    return re.sub(r"<[^>]+>", " ", s)


def field(html, label):
    # labels appear as "Label:" followed by the value in the next tag/text
    m = re.search(re.escape(label) + r"\s*:?\s*</[^>]+>\s*<[^>]+>\s*([^<]+)", html)
    if not m:
        m = re.search(re.escape(label) + r"\s*:?\s*([0-9][0-9.\- ]*)", strip_tags(html))
    return m.group(1).strip() if m else None


def parse_profile(html):
    txt = strip_tags(html)
    def near(label):
        m = re.search(re.escape(label) + r"\s*:?\s*([^\n<]{1,40})", txt)
        return m.group(1).strip() if m else None
    # name from <title> or h1
    name = None
    mh = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.DOTALL | re.IGNORECASE)
    if mh:
        cand = re.sub(r"\s+", " ", strip_tags(mh.group(1))).strip()
        if cand and re.search(r"[A-Za-z]", cand):
            name = cand.split(" - ")[0].strip()
    if not name:
        mt = re.search(r"<title>\s*([^<|]{2,})", html)
        if mt:
            name = re.sub(r"\s+", " ", mt.group(1)).strip().split(" - ")[0].strip() or None
    dob = None
    md = re.search(r"Data urodzenia\s*:?\s*(\d{2})\.(\d{2})\.(\d{4})", txt)
    if md:
        dob = f"{md.group(3)}-{md.group(2)}-{md.group(1)}"
    def num(label):
        m = re.search(re.escape(label) + r"\s*:?\s*(\d{2,3})", txt)
        return int(m.group(1)) if m else None
    height = num("Wzrost")
    weight = num("Waga")
    reach = num(r"Zasięg z wyskoku do ataku") or num("Zasięg")
    pos = None
    mp = re.search(r"Pozycja\s*:?\s*([^\n<0-9]{3,20})", txt)
    if mp:
        pos = mp.group(1).strip()
    return dict(name=name, dob=dob, height_cm=height, weight_kg=weight, reach_cm=reach, position=pos)


def sb():
    url = (os.environ.get("SUPABASE_URL") or "https://vrosepjopwqgfnpefkki.supabase.co").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not key:
        print("SUPABASE_SERVICE_ROLE_KEY missing", file=sys.stderr); sys.exit(1)
    return url, key


def upsert(url, key, rows):
    if not rows:
        return
    hdr = {"apikey": key, "Authorization": f"Bearer {key}",
           "Content-Type": "application/json",
           "Prefer": "resolution=merge-duplicates,return=minimal"}
    for i in range(0, len(rows), 500):
        chunk = rows[i:i + 500]
        r = requests.post(f"{url}/rest/v1/pl_bio_staging?on_conflict=domain,player_no",
                          headers=hdr, data=json.dumps(chunk), timeout=90)
        if not r.ok:
            print(f"  ! upsert failed {r.status_code}: {r.text[:300]}", file=sys.stderr); r.raise_for_status()


def discover():
    for domain, gender in SITES:
        players = collect_players(domain)
        named = {k: v for k, v in players.items() if v}
        print(f"{domain} ({gender}): {len(players)} ids, {len(named)} with names")
        for pid, nm in list(named.items())[:4]:
            print(f"    {pid}: {nm}")


def bio():
    url, key = sb()
    total = 0; good = 0
    for domain, gender in SITES:
        players = collect_players(domain)
        print(f"{domain} ({gender}): {len(players)} ids")
        rows = []
        for pid, listing_name in players.items():
            html = get(f"https://{domain}/players/id/{pid}/nocookies/1.html")
            if not html:
                continue
            p = parse_profile(html)
            name = listing_name or p["name"]
            if not (p["dob"] or p["height_cm"] or p["reach_cm"]):
                continue
            good += 1
            rows.append({"player_no": pid, "domain": domain, "gender": gender,
                         "name": name, "dob": p["dob"], "height_cm": p["height_cm"],
                         "weight_kg": p["weight_kg"], "reach_cm": p["reach_cm"],
                         "position": p["position"], "raw": p})
            total += 1
            time.sleep(0.25)
            if len(rows) >= 300:
                upsert(url, key, rows); rows = []
        upsert(url, key, rows)
    print(f"done: {good} profiles with data upserted")


def probe():
    html = get("https://www.tauronliga.pl/players/nocookies/1.html") or ""
    print("LISTING len", len(html))
    m = re.search(r"/players/id/\d+/", html)
    if m:
        i = m.start()
        print("=== listing window around first id link ===")
        print(repr(html[max(0, i - 400):i + 400]))
    prof = get("https://www.tauronliga.pl/players/id/2151/nocookies/1.html") or ""
    print("PROFILE len", len(prof))
    j = prof.lower().find("adamczyk")
    print("name 'adamczyk' in static profile:", j)
    if j >= 0:
        print(repr(prof[max(0, j - 300):j + 100]))
    k = prof.find("Data urodzenia")
    if k >= 0:
        print("=== profile window around dob ===")
        print(repr(prof[max(0, k - 200):k + 200]))


if __name__ == "__main__":
    mode = (sys.argv[1] if len(sys.argv) > 1 else "--discover").lstrip("-")
    if mode == "discover":
        discover()
    elif mode == "bio":
        bio()
    elif mode == "probe":
        probe()
    else:
        print("usage: pl_league.py --discover|--bio|--probe"); sys.exit(1)
