"""
Daily alerts digest. Evaluates player alerts against current ratings and emails
each owner a digest of newly-triggered alerts via Resend. Runs on GitHub Actions.

Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY (optional — without it,
nothing is sent and baselines are left untouched so no crossings are lost),
ALERTS_FROM (verified Resend sender, default 'VolleyRatings <alerts@volleyratings.com>').
"""
import os, sys, json, datetime
import requests

SB = os.environ.get("SUPABASE_URL", "https://vrosepjopwqgfnpefkki.supabase.co").rstrip("/")
KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
RESEND = os.environ.get("RESEND_API_KEY")
FROM = os.environ.get("ALERTS_FROM", "VolleyRatings <alerts@volleyratings.com>")
SITE = "https://volleyratings.vercel.app"

if not KEY:
    print("SUPABASE_SERVICE_ROLE_KEY missing", file=sys.stderr); sys.exit(1)
H = {"apikey": KEY, "Authorization": f"Bearer {KEY}", "Content-Type": "application/json"}


def sb_get(path):
    r = requests.get(f"{SB}/rest/v1/{path}", headers=H, timeout=40)
    r.raise_for_status(); return r.json()


def sb_patch(path, body):
    requests.patch(f"{SB}/rest/v1/{path}", headers={**H, "Prefer": "return=minimal"}, data=json.dumps(body), timeout=40).raise_for_status()


def satisfies(cur, threshold, direction):
    if threshold is None:
        return None  # change-type handled separately
    return cur <= threshold if direction == "below" else cur >= threshold


def main():
    alerts = sb_get("alerts?active=eq.true&select=id,owner_id,player_id,threshold,direction,baseline,label,players(slug)")
    if not alerts:
        print("no active alerts"); return
    slugs = list({a["players"]["slug"] for a in alerts if a.get("players")})
    cat = {}
    if slugs:
        inlist = ",".join(f'"{s}"' for s in slugs)
        for row in sb_get(f"player_catalog?player_slug=in.({inlist})&select=player_slug,rating"):
            cat[row["player_slug"]] = row["rating"]

    by_owner = {}
    updates = []  # (id, new_baseline)
    for a in alerts:
        slug = a.get("players", {}).get("slug") if a.get("players") else None
        cur = cat.get(slug)
        if cur is None:
            continue
        base = a.get("baseline")
        fired = False
        if a["threshold"] is not None:
            now_ok = satisfies(cur, a["threshold"], a["direction"])
            was_ok = satisfies(base, a["threshold"], a["direction"]) if base is not None else False
            fired = bool(now_ok and not was_ok)  # only on the crossing
        else:
            fired = base is not None and round(cur) != round(base)
        if fired:
            by_owner.setdefault(a["owner_id"], []).append((a["label"] or slug, slug, cur, a["threshold"], a["direction"]))
        updates.append((a["id"], cur))

    if not RESEND:
        print(f"{sum(len(v) for v in by_owner.values())} would fire, but RESEND_API_KEY unset — not sending, baselines untouched.")
        return

    # owner emails
    sent = 0
    for owner, items in by_owner.items():
        prof = sb_get(f"profiles?id=eq.{owner}&select=email,full_name")
        email = prof[0]["email"] if prof and prof[0].get("email") else None
        if not email:
            continue
        rows = "".join(
            f'<tr><td style="padding:6px 0"><a href="{SITE}/en/players/{slug}">{label}</a></td>'
            f'<td style="padding:6px 0;text-align:right"><b>VR {round(cur)}</b>'
            + (f' (≥{th})' if th is not None and dirn != 'below' else f' (≤{th})' if th is not None else ' changed')
            + "</td></tr>"
            for (label, slug, cur, th, dirn) in items
        )
        html = f"""<div style="font-family:system-ui;max-width:520px">
          <h2>Your VolleyRatings alerts</h2>
          <p>{len(items)} of your watched players triggered an alert:</p>
          <table style="width:100%;border-collapse:collapse">{rows}</table>
          <p><a href="{SITE}/en/dashboard/alerts">Manage alerts →</a></p></div>"""
        r = requests.post("https://api.resend.com/emails", headers={"Authorization": f"Bearer {RESEND}", "Content-Type": "application/json"},
                          data=json.dumps({"from": FROM, "to": [email], "subject": f"{len(items)} player alert(s) triggered", "html": html}), timeout=40)
        if r.ok:
            sent += 1
        else:
            print(f"resend {r.status_code}: {r.text[:200]}", file=sys.stderr)

    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    for aid, cur in updates:
        sb_patch(f"alerts?id=eq.{aid}", {"baseline": cur, "last_checked": now})
    print(f"sent {sent} digest email(s); updated {len(updates)} baselines.")


if __name__ == "__main__":
    main()
