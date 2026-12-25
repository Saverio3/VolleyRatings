import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { getAccount } from "@/lib/auth";
import { getPlayer } from "@/lib/data";
import type { Player } from "@/lib/data/types";

/** Slugs in the signed-in user's default shortlist (empty when logged out). */
export async function getSavedSlugs(): Promise<Set<string>> {
  const account = await getAccount();
  if (!account) return new Set();
  const sb = createServerSupabase();
  const { data: list } = await sb.from("shortlists").select("id").eq("owner_id", account.id).order("created_at").limit(1).maybeSingle();
  if (!(list as any)?.id) return new Set();
  const { data } = await sb.from("shortlist_players").select("players(slug)").eq("shortlist_id", (list as any).id);
  return new Set((data ?? []).map((r: any) => r.players?.slug).filter(Boolean));
}

export async function getShortlist(): Promise<Player[]> {
  const slugs = [...(await getSavedSlugs())];
  const players = await Promise.all(slugs.map((s) => getPlayer(s)));
  return players.filter(Boolean) as Player[];
}

export type ShortlistPlayer = { slug: string; name: string; position: string | null; nationality: string | null; club: string | null; logoUrl: string | null; rating: number | null; note: string };
export type ShortlistFull = { id: string; name: string; color: string; shared: boolean; players: ShortlistPlayer[] };

export async function getShortlistsFull(): Promise<ShortlistFull[]> {
  const account = await getAccount();
  if (!account) return [];
  const sb = createServerSupabase();
  const { data: lists } = await sb.from("shortlists").select("id,name,color,shared,created_at").eq("owner_id", account.id).order("created_at");
  if (!lists?.length) return [];
  const ids = (lists as any[]).map((l) => l.id);
  const { data: links } = await sb.from("shortlist_players").select("shortlist_id, note, added_at, players(slug)").in("shortlist_id", ids).order("added_at");
  const slugs = [...new Set((links ?? []).map((l: any) => l.players?.slug).filter(Boolean))];
  let catalog: Record<string, any> = {};
  if (slugs.length) {
    const { data: pc } = await sb.from("player_catalog").select("player_slug,name,position,nationality,club_name,club_logo,rating").in("player_slug", slugs);
    catalog = Object.fromEntries((pc ?? []).map((p: any) => [p.player_slug, p]));
  }
  return (lists as any[]).map((l) => ({
    id: l.id, name: l.name, color: l.color ?? "#22E07A", shared: !!l.shared,
    players: (links ?? []).filter((x: any) => x.shortlist_id === l.id).map((x: any) => {
      const slug = x.players?.slug; const p = catalog[slug] || {};
      return { slug, name: p.name ?? slug, position: p.position ?? null, nationality: p.nationality ?? null, club: p.club_name ?? null, logoUrl: p.club_logo ?? null, rating: p.rating ?? null, note: x.note ?? "" };
    }).filter((x: any) => x.slug),
  }));
}

/** Just id+name+color of the user's lists (for pickers). */
export async function getShortlistMeta() {
  const account = await getAccount();
  if (!account) return [];
  const sb = createServerSupabase();
  const { data } = await sb.from("shortlists").select("id,name,color").eq("owner_id", account.id).order("created_at");
  return (data ?? []) as { id: string; name: string; color: string }[];
}

export async function getScoutNotes(slug: string) {
  const account = await getAccount();
  if (!account) return [];
  const sb = createServerSupabase();
  const { data } = await sb
    .from("scout_notes")
    .select("id, body, created_at, players!inner(slug)")
    .eq("owner_id", account.id)
    .eq("players.slug", slug)
    .order("created_at", { ascending: false });
  return (data ?? []).map((n: any) => ({ id: n.id, body: n.body, createdAt: n.created_at }));
}

export async function getSavedSearches() {
  const account = await getAccount();
  if (!account) return [];
  const sb = createServerSupabase();
  const { data } = await sb.from("saved_searches").select("id, name, query, alert, created_at").eq("owner_id", account.id).order("created_at", { ascending: false });
  return (data ?? []) as any[];
}

export async function getShadowTeams() {
  const account = await getAccount();
  if (!account) return [];
  const sb = createServerSupabase();
  const { data } = await sb.from("shadow_teams").select("id, name, formation, slots, created_at").eq("owner_id", account.id).order("created_at", { ascending: false });
  return (data ?? []) as any[];
}
