/**
 * fetch-logos.ts — populate clubs.logo_url with third-party club/school logos.
 *
 * Logos are trademarks of their owners and are used here for identification only
 * (nominative use); see the Terms. This loader stores a source URL per club.
 *
 * Needs network + a service-role key, so run it in CI (GitHub Actions) or locally
 * with env set — NOT in the sandboxed build box:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx scripts/fetch-logos.ts [--dry]
 *
 * Phase 1 (implemented): US colleges via ESPN's public teams API.
 * Phase 2 (stub below): European pro clubs via Wikidata P154. Left unimplemented
 * on purpose — pro-club matching needs its own pass and verification.
 */
import { createClient } from "@supabase/supabase-js";

const DRY = process.argv.includes("--dry");
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SERVICE_KEY) { console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }
const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

const norm = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/\b(university|univ|college|the|at)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ").trim();

/** Phase 1 — US colleges (women's college volleyball) from ESPN. */
async function espnCollegeLogos(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const url = "https://site.api.espn.com/apis/site/v2/sports/volleyball/womens-college-volleyball/teams?limit=1000";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`ESPN ${res.status}`);
  const json: any = await res.json();
  const teams = json?.sports?.[0]?.leagues?.[0]?.teams ?? [];
  for (const entry of teams) {
    const t = entry.team ?? entry;
    const logo: string | undefined = t?.logos?.[0]?.href;
    if (!logo) continue;
    for (const key of [t.location, t.shortDisplayName, t.displayName, t.nickname, t.name].filter(Boolean)) {
      const k = norm(String(key));
      if (k && !map.has(k)) map.set(k, logo);
    }
  }
  return map;
}

async function run() {
  console.log(`fetch-logos ${DRY ? "(dry run)" : ""}`);
  const logos = await espnCollegeLogos();
  console.log(`ESPN: ${logos.size} name keys resolved`);

  // NCAA clubs that still need a logo
  const { data: clubs, error } = await db
    .from("clubs")
    .select("id,name,logo_url,leagues!inner(name)")
    .ilike("leagues.name", "%NCAA%");
  if (error) throw error;

  let matched = 0; const unmatched: string[] = [];
  for (const c of clubs ?? []) {
    if ((c as any).logo_url) continue;
    const hit = logos.get(norm(c.name));
    if (!hit) { unmatched.push(c.name); continue; }
    matched++;
    if (!DRY) {
      const { error: ue } = await db.from("clubs").update({ logo_url: hit }).eq("id", c.id);
      if (ue) console.error(`update ${c.name}:`, ue.message);
    }
  }
  console.log(`matched ${matched}/${(clubs ?? []).length} NCAA clubs`);
  if (unmatched.length) console.log(`unmatched (${unmatched.length}):`, unmatched.slice(0, 40).join(", "));
  console.log("Phase 2 (European pro clubs via Wikidata P154) not yet implemented.");
}

run().catch((e) => { console.error(e); process.exit(1); });
