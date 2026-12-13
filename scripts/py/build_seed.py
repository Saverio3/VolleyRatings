"""
Build the VolleyRatings seed from real NCAA D1 women's play-by-play (2024).
Outputs JSON matching the Supabase schema → data/seed/*.json, loaded by scripts/seed.ts.

Produces: leagues, clubs, players (with inferred position), player_seasons (real box
stats), ratings (opponent-adjusted + empirical-Bayes shrunk, 0–100 with uncertainty +
percentile by position). This is REAL data — the live seed until EU leagues flow in.
"""
import json, os, re, hashlib
import numpy as np, pandas as pd
from scipy import optimize, stats

SRC = os.environ.get("VR_PBP", "/home/claude/ncaa_vb_raw/wvb_pbp_div1_2024.csv")
OUT = os.environ.get("VR_SEED_OUT", "/home/claude/volleyratings/data/seed")
SEASON = "2024"
MIN_RATED = 50  # attempts needed for a published rating
os.makedirs(OUT, exist_ok=True)

def slugify(s):
    s = re.sub(r"[^a-z0-9]+", "-", s.lower().strip())
    return re.sub(r"(^-|-$)", "", s)

print("loading", SRC)
df = pd.read_csv(SRC, dtype=str).fillna("")
df = df[df["player"].str.strip() != ""]
ev, pl, tm = df["event"].values, df["player"].values, df["team"].values

# ─── per-player event counts ───
counts = df.groupby(["team", "player", "event"]).size().unstack(fill_value=0)
def col(c): return counts[c] if c in counts.columns else 0
agg = pd.DataFrame({
    "attempts": col("Attack"),
    "kills": col("Kill") + col("First ball kill"),
    "attack_errors": col("Attack error"),
    "blocks": col("Block"),
    "digs": col("Dig"),
    "aces": col("Ace"),
    "serve_errors": col("Service error"),
    "receptions": col("Reception"),
    "assists": col("Set"),
}).reset_index()

# ─── opponent-adjusted kill rate (attack-level) ───
is_att = ev == "Attack"
nxt_ev = np.empty(len(ev), object); nxt_ev[:-1] = ev[1:]
nxt_pl = np.empty(len(pl), object); nxt_pl[:-1] = pl[1:]
kill_flag = is_att & (nxt_pl == pl) & np.isin(nxt_ev, ["Kill", "First ball kill"])
att = df.loc[is_att, ["team", "player", "home_team", "away_team"]].copy()
att["kill"] = kill_flag[is_att].astype(int)
att["opp"] = np.where(att["team"] == att["home_team"], att["away_team"], att["home_team"])
league_rate = att["kill"].mean()
off = att.groupby(["team", "player"])["kill"].mean()
for _ in range(3):
    m = att.merge(off.rename("off_cur"), left_on=["team", "player"], right_index=True, how="left")
    d = m.groupby("opp").apply(lambda g: (g["kill"] - (g["off_cur"] - league_rate)).mean(), include_groups=False)
    m = m.drop(columns="off_cur").merge(d.rename("dopp"), left_on="opp", right_index=True, how="left")
    off = m.groupby(["team", "player"]).apply(lambda g: (g["kill"] - (g["dopp"] - league_rate)).mean(), include_groups=False)
adj = off.rename("adj_rate").reset_index()
agg = agg.merge(adj, on=["team", "player"], how="left")

# drop non-player rows (substitution/timeout text) and keep real contributors only
junk = agg["player"].str.contains(r"[;:]|subs|timeout|point |challenge|sanction|media|^team$", case=False, regex=True)
agg = agg[~junk].copy()
stat_cols = ["attempts", "kills", "attack_errors", "blocks", "digs", "aces", "serve_errors", "receptions", "assists"]
agg["total_actions"] = agg[stat_cols].sum(axis=1)
agg = agg[agg["total_actions"] >= 20].reset_index(drop=True)

# ─── empirical-Bayes shrink on (kills, attempts) ───
rated = agg[agg["attempts"] >= MIN_RATED].copy()
k, n = rated["kills"].values.astype(float), rated["attempts"].values.astype(float)
def nll(p):
    a, b = np.exp(p); return -stats.betabinom.logpmf(k, n, a, b).sum()
a_, b_ = np.exp(optimize.minimize(nll, np.log([8., 12.]), method="Nelder-Mead").x)
rated["raw_rate"] = k / n
rated["shrunk"] = (k + a_) / (n + a_ + b_)
# combine shrinkage with opponent-adjustment delta
rated["skill"] = (rated["shrunk"] + (rated["adj_rate"] - rated["raw_rate"]).fillna(0)).clip(0.05, 0.75)
# posterior sd (beta) for uncertainty band
post_a = k + a_; post_b = (n - k) + b_
rated["post_sd"] = np.sqrt(post_a * post_b / ((post_a + post_b) ** 2 * (post_a + post_b + 1)))

# ─── position inference from event mix ───
def infer_pos(r):
    at, se, bl, di, rc = r["attempts"], r["assists"], r["blocks"], r["digs"], r["receptions"]
    tot = at + se + bl + di + rc + 1
    # Setter: assists dominate the action mix.
    if se > max(at, 40) and se / tot > 0.3: return "S"
    # Libero: essentially no attacking/blocking, lives in serve-receive & defence.
    if at < 15 and bl < 8 and (di + rc) > 40: return "L"
    if at >= 15:
        br = bl / (at + 1)   # block rate
        rr = rc / (at + 1)   # reception rate (passers = outside hitters)
        if rr >= 0.35: return "OH"     # passes in serve-receive
        if br >= 0.22: return "MB"     # blocks a lot, rarely passes
        return "OPP"                    # attacks, low reception, low block
    if (di + rc) > 30: return "L"
    return "OH"
agg["position"] = agg.apply(infer_pos, axis=1)
pos_map = dict(zip(zip(agg["team"], agg["player"]), agg["position"]))

# ─── rating 0–100 (z within position) + percentile ───
rated["position"] = [pos_map[(t, p)] for t, p in zip(rated["team"], rated["player"])]
def to_rating(g):
    z = (g["skill"] - g["skill"].mean()) / (g["skill"].std(ddof=0) + 1e-9)
    g = g.assign(rating=(50 + 15 * z).clip(1, 99).round(1))
    g = g.assign(percentile=(g["skill"].rank(pct=True) * 100).round().astype(int))
    band = (15 * g["post_sd"] / (g["skill"].std(ddof=0) + 1e-9)).clip(1, 12)
    g = g.assign(rating_low=(g["rating"] - band).clip(1, 99).round(1),
                 rating_high=(g["rating"] + band).clip(1, 99).round(1))
    return g
rated = rated.groupby("position", group_keys=False).apply(to_rating)
rate_map = {(r["team"], r["player"]): r for _, r in rated.iterrows()}

# ─── assemble JSON ───
league = {"slug": "ncaa-d1-women", "name": "NCAA Division I Women", "country": "US",
          "gender": "women", "tier": 1, "strength_coefficient": 1.0}
club_names = sorted(set(agg["team"]) | set(att["home_team"]) | set(att["away_team"]) - {""})
clubs = [{"slug": slugify(c), "name": c, "league_slug": "ncaa-d1-women", "country": "US"} for c in club_names if c]

players, seasons, ratings = [], [], []
seen = {}
for _, r in agg.iterrows():
    team, name = r["team"], r["player"]
    base = slugify(name)
    slug = base if seen.get(base, 0) == 0 else f"{base}-{seen[base]}"
    seen[base] = seen.get(base, 0) + 1
    players.append({"slug": slug, "full_name": name, "position": r["position"],
                    "nationality": None, "club_slug": slugify(team)})
    seasons.append({"player_slug": slug, "league_slug": "ncaa-d1-women", "club_slug": slugify(team),
                    "season": SEASON, "attempts": int(r["attempts"]), "kills": int(r["kills"]),
                    "attack_errors": int(r["attack_errors"]), "blocks": int(r["blocks"]),
                    "digs": int(r["digs"]), "aces": int(r["aces"]),
                    "serve_errors": int(r["serve_errors"]), "receptions": int(r["receptions"])})
    rr = rate_map.get((team, name))
    if rr is not None:
        ratings.append({"player_slug": slug, "season": SEASON, "rating": float(rr["rating"]),
                        "rating_low": float(rr["rating_low"]), "rating_high": float(rr["rating_high"]),
                        "percentile": int(rr["percentile"]), "role": pos_map.get((team, name)),
                        "potential": None, "method_version": "v1"})

for fn, data in [("leagues", [league]), ("clubs", clubs), ("players", players),
                 ("player_seasons", seasons), ("ratings", ratings)]:
    with open(f"{OUT}/{fn}.json", "w") as f:
        json.dump(data, f, ensure_ascii=False)
    print(f"{fn}: {len(data)}")
print("league kill rate", round(league_rate, 3), "| rated players", len(ratings))
