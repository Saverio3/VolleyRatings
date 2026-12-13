"""
EU league scraper framework — runs on GitHub Actions (open network), not the build sandbox.

Each league is a small adapter that returns rows in the VolleyRatings seed schema
(leagues / clubs / players / player_seasons). scripts/seed.ts then upserts them to
Supabase, and ratings are computed by scripts/py/rate.py.

NOTE: the per-site CSS/JSON selectors below are marked TODO — they must be validated
against the live pages on the first Actions run (the build sandbox cannot reach these
sites). The framework, output contract and upload path are complete and tested.
"""
import argparse, json, os, sys, time
from dataclasses import dataclass, field, asdict

try:
    import requests
    from bs4 import BeautifulSoup  # noqa: F401  (used by adapters)
except ImportError:
    print("Run inside the Action (requests + beautifulsoup4 installed).", file=sys.stderr)
    raise

OUT = os.environ.get("VR_SEED_OUT", "data/seed")
os.makedirs(OUT, exist_ok=True)
HEADERS = {"User-Agent": "VolleyRatingsBot/1.0 (+https://volleyratings.com/about)"}

@dataclass
class Scraped:
    league: dict
    clubs: list = field(default_factory=list)
    players: list = field(default_factory=list)
    player_seasons: list = field(default_factory=list)

def get(url: str, **kw):
    for attempt in range(3):
        r = requests.get(url, headers=HEADERS, timeout=30, **kw)
        if r.ok:
            return r
        time.sleep(2 * (attempt + 1))
    r.raise_for_status()

# ─── League adapters ──────────────────────────────────────────────
def scrape_lega_volley_femminile(season: str) -> Scraped:
    """Italian women's Serie A1. Source: Lega Volley Femminile / Volleyball World stats.
    TODO: fill selectors — validate on first Actions run."""
    league = {"slug": "it-a1-women", "name": "Serie A1 Femminile", "country": "IT",
              "gender": "women", "tier": 1, "strength_coefficient": 1.15}
    s = Scraped(league=league)
    # TODO: fetch standings → clubs; fetch each club roster → players;
    #       fetch per-player season stats → player_seasons (schema in build_seed.py).
    #       Append dicts to s.clubs / s.players / s.player_seasons.
    return s

def scrape_greek_a1_women(season: str) -> Scraped:
    """Greek women's Volley League. Source: HVF. TODO: selectors."""
    league = {"slug": "gr-a1-women", "name": "Greek Volley League (Women)", "country": "GR",
              "gender": "women", "tier": 1, "strength_coefficient": 0.9}
    return Scraped(league=league)

ADAPTERS = {
    "it-a1-women": scrape_lega_volley_femminile,
    "gr-a1-women": scrape_greek_a1_women,
}

def merge_into_seed(s: Scraped):
    """Merge a league's rows into the shared seed JSON (idempotent by slug)."""
    def load(f):
        p = f"{OUT}/{f}.json"
        return json.load(open(p)) if os.path.exists(p) else []
    def save(f, rows, key):
        existing = {r[key]: r for r in load(f)}
        for r in rows: existing[r[key]] = r
        json.dump(list(existing.values()), open(f"{OUT}/{f}.json", "w"), ensure_ascii=False)
    save("leagues", [s.league], "slug")
    save("clubs", s.clubs, "slug")
    save("players", s.players, "slug")
    # player_seasons keyed by composite
    for r in s.player_seasons: r["_k"] = f"{r['player_slug']}|{r['league_slug']}|{r['season']}"
    save("player_seasons", s.player_seasons, "_k")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--league", required=True, choices=list(ADAPTERS))
    ap.add_argument("--season", default="2025")
    a = ap.parse_args()
    s = ADAPTERS[a.league](a.season)
    merge_into_seed(s)
    print(f"{a.league}: clubs={len(s.clubs)} players={len(s.players)} seasons={len(s.player_seasons)}")

if __name__ == "__main__":
    main()
