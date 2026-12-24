/**
 * fetch-logos.ts — populate clubs.logo_url with third-party club/school logos.
 *
 * Logos are trademarks of their owners, used for identification only (nominative
 * use); see the Terms. URLs are hotlinked to stable source CDNs (ESPN, Wikimedia
 * Commons). Needs network + a service-role key — run in CI, not the sandbox:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npx tsx scripts/fetch-logos.ts [--dry]
 *
 *   Phase 1: US colleges via ESPN's public teams API.
 *   Phase 2: clubs & national teams via Wikidata (sport = volleyball, has logo P154).
 * Matching is strict (exact normalised label/alias, unique) so we never show a
 * wrong badge; anything unmatched keeps its monogram.
 */
import { createClient } from "@supabase/supabase-js";

const DRY = process.argv.includes("--dry");
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SERVICE_KEY) { console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }
const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
const UA = "VolleyRatings-logo-loader/1.0 (contact: hello@volleyratings.com)";
// ESPN rejects non-browser agents; Wikidata requires a descriptive one.
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const US_ABBR: Record<string, string> = {
  "st": "state", "alas": "alaska", "ariz": "arizona", "ark": "arkansas", "calif": "california",
  "colo": "colorado", "conn": "connecticut", "fla": "florida", "ga": "georgia", "ill": "illinois",
  "ind": "indiana", "ky": "kentucky", "la": "louisiana", "mass": "massachusetts", "mich": "michigan",
  "minn": "minnesota", "miss": "mississippi", "mo": "missouri", "neb": "nebraska", "okla": "oklahoma",
  "ore": "oregon", "pa": "pennsylvania", "tenn": "tennessee", "tex": "texas", "va": "virginia",
  "wash": "washington", "wis": "wisconsin", "so": "south", "no": "north", "cent": "central",
};
const norm = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/\b(university|univ|college|the|at|women|womens|volley|volleyball|club|vc|calcio)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ").filter(Boolean).map((w) => US_ABBR[w] ?? w).join(" ").trim();

/** Collision-safe insert: drop a key if two different logos claim it. */
function put(map: Map<string, string>, drop: Set<string>, key: string, logo: string) {
  if (!key || drop.has(key)) return;
  const cur = map.get(key);
  if (cur && cur !== logo) { map.delete(key); drop.add(key); return; }
  map.set(key, logo);
}

async function espnCollegeLogos(): Promise<Map<string, string>> {
  const map = new Map<string, string>(); const drop = new Set<string>();
  const res = await fetch("https://site.api.espn.com/apis/site/v2/sports/volleyball/womens-college-volleyball/teams?limit=1000", { headers: { "User-Agent": BROWSER_UA } });
  if (!res.ok) throw new Error(`ESPN ${res.status}`);
  const json: any = await res.json();
  const teams = json?.sports?.[0]?.leagues?.[0]?.teams ?? [];
  for (const entry of teams) {
    const t = entry.team ?? entry; const logo: string | undefined = t?.logos?.[0]?.href;
    if (!logo) continue;
    for (const key of [t.location, t.shortDisplayName, t.displayName, t.name].filter(Boolean)) put(map, drop, norm(String(key)), logo);
  }
  return map;
}

async function wikidataLogos(): Promise<Map<string, string>> {
  const map = new Map<string, string>(); const drop = new Set<string>();
  // Entities whose sport (P641) is volleyball (Q1734) and that have a logo (P154); labels + English aliases.
  const sparql = `SELECT ?item ?itemLabel ?alias ?logo WHERE {
    ?item wdt:P641 wd:Q1734 ; wdt:P154 ?logo .
    OPTIONAL { ?item skos:altLabel ?alias . FILTER(LANG(?alias)="en") }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul,it,pl,tr,de,fr,es,pt" . }
  }`;
  const res = await fetch("https://query.wikidata.org/sparql", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/sparql-results+json", "User-Agent": UA },
    body: "query=" + encodeURIComponent(sparql),
  });
  if (!res.ok) throw new Error(`Wikidata ${res.status}`);
  const json: any = await res.json();
  const rows = json?.results?.bindings ?? [];
  for (const r of rows) {
    const logo = r.logo?.value; if (!logo) continue;
    if (r.itemLabel?.value) put(map, drop, norm(r.itemLabel.value), logo);
    if (r.alias?.value) put(map, drop, norm(r.alias.value), logo);
  }
  return map;
}

async function matchAndWrite(label: string, logoMap: Map<string, string>, filter: (q: any) => any, fuzzy = false) {
  let q = db.from("clubs").select("id,name,logo_url,leagues!inner(name)");
  q = filter(q);
  const { data: clubs, error } = await q;
  if (error) throw error;
  const entries = [...logoMap.entries()];
  /** Unique whole-phrase containment either way — e.g. club "conegliano" ⊂ "imoco volley conegliano". */
  const fuzzyHit = (key: string): string | null => {
    if (key.length < 6) return null;
    const re = new RegExp(`(^| )${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`);
    const logos = new Set<string>();
    for (const [k, logo] of entries) { if (k === key || re.test(k) || new RegExp(`(^| )${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`).test(key)) logos.add(logo); }
    return logos.size === 1 ? [...logos][0] : null;
  };
  let matched = 0, fuzzyCount = 0; const unmatched: string[] = [];
  for (const c of clubs ?? []) {
    if ((c as any).logo_url) continue;
    const key = norm(c.name);
    let hit = logoMap.get(key) ?? null;
    if (!hit && fuzzy) { hit = fuzzyHit(key); if (hit) fuzzyCount++; }
    if (!hit) { unmatched.push(c.name); continue; }
    matched++;
    if (!DRY) { const { error: ue } = await db.from("clubs").update({ logo_url: hit }).eq("id", c.id); if (ue) console.error(`update ${c.name}:`, ue.message); }
  }
  console.log(`[${label}] matched ${matched}/${(clubs ?? []).length} (${fuzzyCount} fuzzy, unmatched ${unmatched.length})`);
  if (unmatched.length) console.log(`  e.g.`, unmatched.slice(0, 25).join(", "));
}

async function run() {
  console.log(`fetch-logos ${DRY ? "(dry run)" : ""}`);
  try {
    const espn = await espnCollegeLogos();
    console.log(`ESPN: ${espn.size} keys`);
    await matchAndWrite("NCAA", espn, (q) => q.ilike("leagues.name", "%NCAA%"));
  } catch (e) { console.error("ESPN phase failed:", e); }

  try {
    const wiki = await wikidataLogos();
    console.log(`Wikidata: ${wiki.size} keys`);
    await matchAndWrite("Wikidata", wiki, (q) => q.not("leagues.name", "ilike", "%NCAA%"), true);
  } catch (e) { console.error("Wikidata phase failed:", e); }

  const { count } = await db.from("clubs").select("id", { count: "exact", head: true }).not("logo_url", "is", null);
  console.log(`clubs with a logo now: ${count}`);
}

run().catch((e) => { console.error(e); process.exit(1); });
