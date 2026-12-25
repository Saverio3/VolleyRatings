"use server";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { getAccount } from "@/lib/auth";
import { withinLimit, can } from "@/lib/usage";

type Result = { ok: boolean; error?: string; [k: string]: any };

async function ctx() {
  const account = await getAccount();
  if (!account) return null;
  return { sb: createServerSupabase(), account };
}

async function playerIdBySlug(sb: ReturnType<typeof createServerSupabase>, slug: string) {
  const { data } = await sb.from("players").select("id").eq("slug", slug).maybeSingle();
  return (data as any)?.id as string | undefined;
}

async function defaultShortlist(sb: ReturnType<typeof createServerSupabase>, userId: string) {
  const { data } = await sb.from("shortlists").select("id").eq("owner_id", userId).order("created_at").limit(1).maybeSingle();
  if ((data as any)?.id) return (data as any).id as string;
  const { data: created } = await sb.from("shortlists").insert({ owner_id: userId, name: "My shortlist" }).select("id").single();
  return (created as any).id as string;
}

export async function toggleSavePlayer(slug: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  const { sb, account } = c;
  const pid = await playerIdBySlug(sb, slug);
  if (!pid) return { ok: false, error: "not_found" };
  const listId = await defaultShortlist(sb, account.id);

  const { data: existing } = await sb.from("shortlist_players").select("player_id").eq("shortlist_id", listId).eq("player_id", pid).maybeSingle();
  if (existing) {
    await sb.from("shortlist_players").delete().eq("shortlist_id", listId).eq("player_id", pid);
    revalidatePath("/dashboard");
    return { ok: true, saved: false };
  }
  const { count } = await sb.from("shortlist_players").select("player_id", { count: "exact", head: true }).eq("shortlist_id", listId);
  if (!withinLimit(account.plan, "savedPlayers", count ?? 0)) return { ok: false, error: "limit" };
  await sb.from("shortlist_players").insert({ shortlist_id: listId, player_id: pid });
  revalidatePath("/dashboard");
  return { ok: true, saved: true };
}

// ─── Teams ──────────────────────────────────────────────────────────
async function myTeamId(sb: ReturnType<typeof createServerSupabase>, userId: string): Promise<string | null> {
  const { data } = await sb.from("team_members").select("team_id").eq("user_id", userId).maybeSingle();
  return (data as any)?.team_id ?? null;
}
export async function createTeam(name: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  if (!can(c.account.plan, "sharedShortlists")) return { ok: false, error: "upgrade" };
  if (await myTeamId(c.sb, c.account.id)) return { ok: false, error: "exists" };
  const { data } = await c.sb.from("teams").insert({ name: name.trim() || "My team", owner_id: c.account.id, plan: c.account.plan }).select("id").single();
  const tid = (data as any)?.id;
  await c.sb.from("team_members").insert({ team_id: tid, user_id: c.account.id, role: "owner" });
  await c.sb.from("profiles").update({ team_id: tid }).eq("id", c.account.id);
  revalidatePath("/dashboard/team");
  return { ok: true, id: tid };
}
export async function addTeamMemberByEmail(email: string, role = "scout"): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  const { data: team } = await c.sb.from("teams").select("id").eq("owner_id", c.account.id).maybeSingle();
  if (!team) return { ok: false, error: "not_owner" };
  const { data: prof } = await c.sb.from("profiles").select("id").ilike("email", email.trim()).maybeSingle();
  if (!prof) return { ok: false, error: "no_user" };
  const { data: ex } = await c.sb.from("team_members").select("user_id").eq("team_id", (team as any).id).eq("user_id", (prof as any).id).maybeSingle();
  if (!ex) await c.sb.from("team_members").insert({ team_id: (team as any).id, user_id: (prof as any).id, role });
  await c.sb.from("profiles").update({ team_id: (team as any).id }).eq("id", (prof as any).id);
  revalidatePath("/dashboard/team");
  return { ok: true };
}
export async function setMemberRole(userId: string, role: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  const { data: team } = await c.sb.from("teams").select("id,owner_id").eq("owner_id", c.account.id).maybeSingle();
  if (!team) return { ok: false, error: "not_owner" };
  if (userId === (team as any).owner_id) return { ok: false, error: "owner" };
  await c.sb.from("team_members").update({ role }).eq("team_id", (team as any).id).eq("user_id", userId);
  revalidatePath("/dashboard/team");
  return { ok: true };
}
export async function removeTeamMember(userId: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  const { data: team } = await c.sb.from("teams").select("id,owner_id").eq("owner_id", c.account.id).maybeSingle();
  if (!team) return { ok: false, error: "not_owner" };
  if (userId === (team as any).owner_id) return { ok: false, error: "owner" };
  await c.sb.from("team_members").delete().eq("team_id", (team as any).id).eq("user_id", userId);
  await c.sb.from("profiles").update({ team_id: null }).eq("id", userId).eq("team_id", (team as any).id);
  revalidatePath("/dashboard/team");
  return { ok: true };
}
export async function shareShortlistWithTeam(listId: string, share: boolean): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  const tid = await myTeamId(c.sb, c.account.id);
  await c.sb.from("shortlists").update({ shared: share, team_id: share ? tid : null }).eq("id", listId).eq("owner_id", c.account.id);
  revalidatePath("/dashboard/shortlists");
  return { ok: true };
}

// ─── Alerts ─────────────────────────────────────────────────────────
export async function createPlayerAlert(slug: string, threshold: number | null, direction: "above" | "below" = "above"): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  const pid = await playerIdBySlug(c.sb, slug);
  if (!pid) return { ok: false, error: "not_found" };
  const { data: pc } = await c.sb.from("player_catalog").select("rating,name").eq("player_slug", slug).maybeSingle();
  await c.sb.from("alerts").insert({
    owner_id: c.account.id, kind: "player", player_id: pid, threshold, direction,
    baseline: (pc as any)?.rating ?? null, label: (pc as any)?.name ?? slug, last_checked: new Date().toISOString(),
  });
  revalidatePath("/dashboard/alerts");
  return { ok: true };
}
export async function deleteAlert(id: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  await c.sb.from("alerts").delete().eq("id", id).eq("owner_id", c.account.id);
  revalidatePath("/dashboard/alerts");
  return { ok: true };
}
export async function toggleAlert(id: string, active: boolean): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  await c.sb.from("alerts").update({ active }).eq("id", id).eq("owner_id", c.account.id);
  revalidatePath("/dashboard/alerts");
  return { ok: true };
}

// ─── Shortlist (multi-list) management ──────────────────────────────
export async function createShortlist(name: string, color = "#22E07A"): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  if (!name.trim()) return { ok: false, error: "empty" };
  const { data } = await c.sb.from("shortlists").insert({ owner_id: c.account.id, name: name.trim(), color }).select("id").single();
  revalidatePath("/dashboard/shortlists");
  return { ok: true, id: (data as any)?.id };
}
export async function renameShortlist(id: string, name: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  await c.sb.from("shortlists").update({ name: name.trim() || "Untitled" }).eq("id", id).eq("owner_id", c.account.id);
  revalidatePath("/dashboard/shortlists");
  return { ok: true };
}
export async function recolorShortlist(id: string, color: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  await c.sb.from("shortlists").update({ color }).eq("id", id).eq("owner_id", c.account.id);
  revalidatePath("/dashboard/shortlists");
  return { ok: true };
}
export async function deleteShortlist(id: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  await c.sb.from("shortlist_players").delete().eq("shortlist_id", id);
  await c.sb.from("shortlists").delete().eq("id", id).eq("owner_id", c.account.id);
  revalidatePath("/dashboard/shortlists");
  return { ok: true };
}
export async function addToList(listId: string, slug: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  const { data: own } = await c.sb.from("shortlists").select("id").eq("id", listId).eq("owner_id", c.account.id).maybeSingle();
  if (!own) return { ok: false, error: "not_found" };
  const pid = await playerIdBySlug(c.sb, slug);
  if (!pid) return { ok: false, error: "not_found" };
  const { count } = await c.sb.from("shortlist_players").select("player_id", { count: "exact", head: true }).eq("shortlist_id", listId);
  if (!withinLimit(c.account.plan, "savedPlayers", count ?? 0)) return { ok: false, error: "limit" };
  const { data: ex } = await c.sb.from("shortlist_players").select("player_id").eq("shortlist_id", listId).eq("player_id", pid).maybeSingle();
  if (!ex) await c.sb.from("shortlist_players").insert({ shortlist_id: listId, player_id: pid });
  revalidatePath("/dashboard/shortlists");
  return { ok: true };
}
export async function removeFromList(listId: string, slug: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  const pid = await playerIdBySlug(c.sb, slug);
  if (!pid) return { ok: false, error: "not_found" };
  await c.sb.from("shortlist_players").delete().eq("shortlist_id", listId).eq("player_id", pid);
  revalidatePath("/dashboard/shortlists");
  return { ok: true };
}
export async function setListNote(listId: string, slug: string, note: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  const pid = await playerIdBySlug(c.sb, slug);
  if (!pid) return { ok: false, error: "not_found" };
  await c.sb.from("shortlist_players").update({ note }).eq("shortlist_id", listId).eq("player_id", pid);
  revalidatePath("/dashboard/shortlists");
  return { ok: true };
}

export async function addScoutNote(slug: string, body: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  if (!can(c.account.plan, "scoutNotes")) return { ok: false, error: "upgrade" };
  const pid = await playerIdBySlug(c.sb, slug);
  if (!pid) return { ok: false, error: "not_found" };
  if (!body.trim()) return { ok: false, error: "empty" };
  await c.sb.from("scout_notes").insert({ owner_id: c.account.id, player_id: pid, body: body.trim() });
  revalidatePath(`/players/${slug}`);
  return { ok: true };
}

export async function deleteScoutNote(id: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  await c.sb.from("scout_notes").delete().eq("id", id).eq("owner_id", c.account.id);
  return { ok: true };
}

export async function saveSearch(name: string, query: Record<string, any>, alert = false): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  const { count } = await c.sb.from("saved_searches").select("id", { count: "exact", head: true }).eq("owner_id", c.account.id);
  if (!withinLimit(c.account.plan, "savedSearches", count ?? 0)) return { ok: false, error: "limit" };
  await c.sb.from("saved_searches").insert({ owner_id: c.account.id, name, query, alert });
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteSavedSearch(id: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  await c.sb.from("saved_searches").delete().eq("id", id).eq("owner_id", c.account.id);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function saveShadowTeam(name: string, formation: string, slots: Record<string, any>): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  if (!can(c.account.plan, "shadowTeam")) return { ok: false, error: "upgrade" };
  const { count } = await c.sb.from("shadow_teams").select("id", { count: "exact", head: true }).eq("owner_id", c.account.id);
  if (!withinLimit(c.account.plan, "shadowTeams", count ?? 0)) return { ok: false, error: "limit" };
  const { data } = await c.sb.from("shadow_teams").insert({ owner_id: c.account.id, name, formation, slots }).select("id").single();
  revalidatePath("/dashboard");
  return { ok: true, id: (data as any)?.id };
}

export async function updateShadowTeam(id: string, name: string, slots: Record<string, any>): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  if (!can(c.account.plan, "shadowTeam")) return { ok: false, error: "upgrade" };
  await c.sb.from("shadow_teams").update({ name, slots }).eq("id", id).eq("owner_id", c.account.id);
  revalidatePath("/dashboard");
  return { ok: true, id };
}

export async function deleteShadowTeam(id: string): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  await c.sb.from("shadow_teams").delete().eq("id", id).eq("owner_id", c.account.id);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateAccount(input: { fullName?: string; locale?: string; clubSlug?: string | null }): Promise<Result> {
  const c = await ctx();
  if (!c) return { ok: false, error: "auth" };
  const patch: Record<string, any> = {};
  if (input.fullName !== undefined) patch.full_name = input.fullName;
  if (input.locale !== undefined) patch.locale = input.locale;
  if (input.clubSlug !== undefined) {
    if (input.clubSlug === null || input.clubSlug === "") patch.affiliated_club_id = null;
    else {
      const { data } = await c.sb.from("clubs").select("id").eq("slug", input.clubSlug).maybeSingle();
      patch.affiliated_club_id = (data as any)?.id ?? null;
    }
  }
  await c.sb.from("profiles").update(patch).eq("id", c.account.id);
  revalidatePath("/account");
  return { ok: true };
}
