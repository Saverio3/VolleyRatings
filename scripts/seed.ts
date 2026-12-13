/**
 * Seed Supabase from data/seed/*.json (real NCAA women's data built by scripts/py/build_seed.py).
 * Run:  npx tsx --env-file=.env.local scripts/seed.ts
 * Idempotent — upserts on natural keys, safe to re-run.
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

// minimal .env.local loader (no dependency) in case --env-file isn't used
if (!process.env.NEXT_PUBLIC_SUPABASE_URL && existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) process.env[m[1]] ??= m[2].replace(/^["']|["']$/g, "");
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY;
if (!url || !key) { console.error("Missing Supabase env (need a URL + service-role key)."); process.exit(1); }
console.log("Target:", url);
const db = createClient(url, key, { auth: { persistSession: false } });

const dir = join(process.cwd(), "data", "seed");
const read = (f: string) => JSON.parse(readFileSync(join(dir, `${f}.json`), "utf8"));
const chunk = <T,>(a: T[], n = 1000) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

async function upsert(table: string, rows: any[], onConflict: string) {
  for (const part of chunk(rows)) {
    const { error } = await db.from(table).upsert(part, { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}
async function idMap(table: string): Promise<Record<string, string>> {
  const map: Record<string, string> = {};
  let from = 0;
  for (;;) {
    const { data, error } = await db.from(table).select("id,slug").range(from, from + 999);
    if (error) throw error;
    if (!data?.length) break;
    data.forEach((r: any) => (map[r.slug] = r.id));
    if (data.length < 1000) break;
    from += 1000;
  }
  return map;
}

async function main() {
  console.log("Seeding VolleyRatings…");

  await upsert("leagues", read("leagues"), "slug");
  const leagues = await idMap("leagues");

  await upsert("clubs", read("clubs").map((c: any) => ({
    slug: c.slug, name: c.name, country: c.country, league_id: leagues[c.league_slug],
  })), "slug");
  const clubs = await idMap("clubs");

  await upsert("players", read("players").map((p: any) => ({
    slug: p.slug, full_name: p.full_name, position: p.position,
    nationality: p.nationality, current_club_id: clubs[p.club_slug],
  })), "slug");
  const players = await idMap("players");

  await upsert("player_seasons", read("player_seasons").map((s: any) => ({
    player_id: players[s.player_slug], league_id: leagues[s.league_slug], club_id: clubs[s.club_slug],
    season: s.season, attempts: s.attempts, kills: s.kills, attack_errors: s.attack_errors,
    blocks: s.blocks, digs: s.digs, aces: s.aces, serve_errors: s.serve_errors, receptions: s.receptions,
  })), "player_id,league_id,season");

  await upsert("ratings", read("ratings").map((r: any) => ({
    player_id: players[r.player_slug], season: r.season, rating: r.rating,
    rating_low: r.rating_low, rating_high: r.rating_high, percentile: r.percentile,
    role: r.role, potential: r.potential, method_version: r.method_version,
  })), "player_id,season");

  console.log(`Done. leagues=${Object.keys(leagues).length} clubs=${Object.keys(clubs).length} players=${Object.keys(players).length}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
