"""
General rating engine for season-aggregate data (EU leagues from the scraper).
NCAA ratings come from build_seed.py (richer play-by-play, opponent-adjusted); this
rates any player-season that doesn't already have one, using:

  skill = empirical-Bayes shrunk kill rate  ×  league strength coefficient (exchange rate)

then maps to a 0–100 rating (z-score within position across the whole pool, so leagues
are comparable), a percentile, and an uncertainty band from the Beta posterior.
Merges into data/seed/ratings.json without overwriting existing ratings.
"""
import json, os
import numpy as np
from scipy import optimize, stats

OUT = os.environ.get("VR_SEED_OUT", "data/seed")
MIN = 50

def load(f):
    p = f"{OUT}/{f}.json"
    return json.load(open(p)) if os.path.exists(p) else []

def main():
    leagues = {l["slug"]: l for l in load("leagues")}
    players = {p["slug"]: p for p in load("players")}
    seasons = load("player_seasons")
    existing = load("ratings")
    have = {(r["player_slug"], r["season"]) for r in existing}

    todo = [s for s in seasons if (s["player_slug"], s["season"]) not in have
            and s.get("attempts", 0) >= MIN]
    if not todo:
        print("rate.py: nothing new to rate.")
        return

    k = np.array([s["kills"] for s in todo], float)
    n = np.array([s["attempts"] for s in todo], float)
    def nll(p):
        a, b = np.exp(p); return -stats.betabinom.logpmf(k, n, a, b).sum()
    a_, b_ = np.exp(optimize.minimize(nll, np.log([8., 12.]), method="Nelder-Mead").x)
    shrunk = (k + a_) / (n + a_ + b_)
    coeff = np.array([leagues.get(s["league_slug"], {}).get("strength_coefficient", 1.0) for s in todo])
    skill = shrunk * coeff
    post_a, post_b = k + a_, (n - k) + b_
    post_sd = np.sqrt(post_a * post_b / ((post_a + post_b) ** 2 * (post_a + post_b + 1)))
    pos = np.array([players.get(s["player_slug"], {}).get("position") or "OH" for s in todo])

    out = list(existing)
    for p in np.unique(pos):
        m = pos == p
        sd = skill[m].std() + 1e-9
        z = (skill[m] - skill[m].mean()) / sd
        rating = np.clip(50 + 15 * z, 1, 99).round(1)
        pct = (stats.rankdata(skill[m]) / m.sum() * 100).round().astype(int)
        band = np.clip(15 * post_sd[m] / sd, 1, 12)
        idx = np.where(m)[0]
        for j, i in enumerate(idx):
            s = todo[i]
            out.append({"player_slug": s["player_slug"], "season": s["season"],
                        "rating": float(rating[j]), "rating_low": float(max(1, rating[j] - band[j])),
                        "rating_high": float(min(99, rating[j] + band[j])), "percentile": int(pct[j]),
                        "role": players.get(s["player_slug"], {}).get("position"),
                        "potential": None, "method_version": "v1-agg"})
    json.dump(out, open(f"{OUT}/ratings.json", "w"), ensure_ascii=False)
    print(f"rate.py: added {len(todo)} ratings (total {len(out)}).")

if __name__ == "__main__":
    main()
