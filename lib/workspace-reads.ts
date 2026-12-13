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
