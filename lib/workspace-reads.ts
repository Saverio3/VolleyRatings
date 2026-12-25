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
export type ShortlistFull = { id: string; name: string; color: string; shared: boolean; owned: boolean; players: ShortlistPlayer[] };

export async function getShortlistsFull(): Promise<ShortlistFull[]> {
  const account = await getAccount();
  if (!account) return [];
  const sb = createServerSupabase();
  const { data: own } = await sb.from("shortlists").select("id,name,color,shared,owner_id,created_at").eq("owner_id", account.id).order("created_at");
  // lists shared within my team by teammates
  const { data: mem } = await sb.from("team_members").select("team_id").eq("user_id", account.id).maybeSingle();
  let shared: any[] = [];
  if ((mem as any)?.team_id) {
    const { data } = await sb.from("shortlists").select("id,name,color,shared,owner_id,created_at").eq("team_id", (mem as any).team_id).eq("shared", true).neq("owner_id", account.id).order("created_at");
    shared = data ?? [];
  }
  const lists = [...(own ?? []), ...shared];
  if (!lists.length) return [];
  const ids = (lists as any[]).map((l) => l.id);
  const { data: links } = await sb.from("shortlist_players").select("shortlist_id, note, added_at, players(slug)").in("shortlist_id", ids).order("added_at");
  const slugs = [...new Set((links ?? []).map((l: any) => l.players?.slug).filter(Boolean))];
  let catalog: Record<string, any> = {};
  if (slugs.length) {
    const { data: pc } = await sb.from("player_catalog").select("player_slug,name,position,nationality,club_name,club_logo,rating").in("player_slug", slugs);
    catalog = Object.fromEntries((pc ?? []).map((p: any) => [p.player_slug, p]));
  }
  return (lists as any[]).map((l) => ({
    id: l.id, name: l.name, color: l.color ?? "#22E07A", shared: !!l.shared, owned: l.owner_id === account.id,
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

export type TeamMember = { userId: string; email: string | null; fullName: string | null; role: string };
export type MyTeam = { id: string; name: string; ownerId: string; isOwner: boolean; myRole: string; members: TeamMember[] } | null;
export async function getMyTeam(): Promise<MyTeam> {
  const account = await getAccount();
  if (!account) return null;
  const sb = createServerSupabase();
  const { data: mem } = await sb.from("team_members").select("team_id, role").eq("user_id", account.id).maybeSingle();
  if (!(mem as any)?.team_id) return null;
  const teamId = (mem as any).team_id;
  const { data: team } = await sb.from("teams").select("id,name,owner_id").eq("id", teamId).maybeSingle();
  if (!team) return null;
  const { data: rows } = await sb.from("team_members").select("user_id, role").eq("team_id", teamId);
  const ids = (rows ?? []).map((r: any) => r.user_id);
  let profiles: Record<string, any> = {};
  if (ids.length) {
    const { data: ps } = await sb.from("profiles").select("id,email,full_name").in("id", ids);
    profiles = Object.fromEntries((ps ?? []).map((p: any) => [p.id, p]));
  }
  return {
    id: (team as any).id, name: (team as any).name, ownerId: (team as any).owner_id,
    isOwner: (team as any).owner_id === account.id, myRole: (mem as any).role,
    members: (rows ?? []).map((r: any) => ({ userId: r.user_id, email: profiles[r.user_id]?.email ?? null, fullName: profiles[r.user_id]?.full_name ?? null, role: r.role })),
  };
}

export type AlertRow = { id: string; label: string; slug: string | null; threshold: number | null; direction: string; baseline: number | null; current: number | null; triggered: boolean; active: boolean };
export async function getAlertsWithStatus(): Promise<AlertRow[]> {
  const account = await getAccount();
  if (!account) return [];
  const sb = createServerSupabase();
  const { data: alerts } = await sb.from("alerts").select("id,threshold,direction,baseline,label,active, players(slug)").eq("owner_id", account.id).order("created_at", { ascending: false });
  if (!alerts?.length) return [];
  const slugs = [...new Set((alerts as any[]).map((a) => a.players?.slug).filter(Boolean))];
  let cat: Record<string, any> = {};
  if (slugs.length) {
    const { data } = await sb.from("player_catalog").select("player_slug,rating").in("player_slug", slugs);
    cat = Object.fromEntries((data ?? []).map((p: any) => [p.player_slug, p]));
  }
  return (alerts as any[]).map((a) => {
    const slug = a.players?.slug ?? null;
    const current = slug ? (cat[slug]?.rating ?? null) : null;
    let triggered = false;
    if (a.active && current != null) {
      if (a.threshold != null) triggered = a.direction === "below" ? current <= a.threshold : current >= a.threshold;
      else if (a.baseline != null) triggered = Math.round(current) !== Math.round(a.baseline);
    }
    return { id: a.id, label: a.label ?? slug ?? "", slug, threshold: a.threshold, direction: a.direction, baseline: a.baseline, current, triggered, active: a.active };
  });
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
