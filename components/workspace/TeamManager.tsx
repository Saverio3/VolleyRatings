"use client";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Users, UserPlus, Trash2, Loader2, Crown, ShieldCheck, Eye } from "lucide-react";
import { createTeam, addTeamMemberByEmail, setMemberRole, removeTeamMember } from "@/lib/actions/workspace";
import type { MyTeam } from "@/lib/workspace-reads";

const ROLE_META: Record<string, { label: string; icon: any }> = {
  owner: { label: "Owner", icon: Crown }, scout: { label: "Scout", icon: ShieldCheck }, viewer: { label: "Viewer", icon: Eye },
};

export function TeamManager({ team }: { team: MyTeam }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [teamName, setTeamName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("scout");
  const [msg, setMsg] = useState<string | null>(null);
  const run = (fn: () => Promise<any>, after?: () => void) => start(async () => { const r = await fn(); if (r && r.ok === false) setMsg(err(r.error)); else { setMsg(null); after?.(); } router.refresh(); });

  if (!team) {
    return (
      <div className="card-elevated mx-auto max-w-md rounded-2xl p-6 text-center">
        <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-volt/15 text-volt"><Users className="h-6 w-6" /></span>
        <h2 className="font-display text-xl font-bold">Create your team</h2>
        <p className="mt-1 text-sm text-muted">Invite scouts, assign roles and share shortlists.</p>
        <div className="mt-4 flex gap-2">
          <input value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Team name" className="h-10 flex-1 rounded-lg border border-line bg-surface px-3 text-sm focus:border-volt" />
          <button onClick={() => run(() => createTeam(teamName || "My team"))} disabled={pending} className="btn btn-primary h-10 px-4 text-sm">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create"}</button>
        </div>
        {msg && <p className="mt-2 text-sm text-amber">{msg}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="card-elevated rounded-2xl p-5">
        <div className="flex items-center gap-2"><Users className="h-5 w-5 text-volt" /><h2 className="font-display text-xl font-bold">{team.name}</h2><span className="chip text-xs">{team.members.length} member{team.members.length > 1 ? "s" : ""}</span></div>

        {team.isOwner && (
          <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
            <div className="min-w-[200px] flex-1">
              <label className="mb-1 block text-xs text-muted">Add member by email (must have an account)</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="scout@club.com" className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-volt" />
            </div>
            <select value={role} onChange={(e) => setRole(e.target.value)} className="h-10 rounded-lg border border-line bg-surface px-2 text-sm"><option value="scout">Scout</option><option value="viewer">Viewer</option></select>
            <button onClick={() => run(() => addTeamMemberByEmail(email, role), () => setEmail(""))} disabled={pending || !email} className="btn btn-primary h-10 px-4 text-sm"><UserPlus className="h-4 w-4" /> Add</button>
          </div>
        )}
        {msg && <p className="mt-2 text-sm text-amber">{msg}</p>}
      </div>

      <div className="space-y-2">
        {team.members.map((m) => {
          const meta = ROLE_META[m.role] ?? ROLE_META.viewer;
          return (
            <div key={m.userId} className="card-elevated flex flex-wrap items-center gap-3 rounded-xl px-4 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface2 font-display font-bold text-muted">{(m.fullName || m.email || "?")[0].toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{m.fullName || m.email || "Member"}</div>
                {m.fullName && m.email && <div className="truncate text-xs text-muted">{m.email}</div>}
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-muted"><meta.icon className="h-3.5 w-3.5" /> {meta.label}</span>
              {team.isOwner && m.userId !== team.ownerId && (
                <>
                  <select value={m.role} onChange={(e) => run(() => setMemberRole(m.userId, e.target.value))} className="h-8 rounded-lg border border-line bg-surface px-2 text-xs"><option value="scout">Scout</option><option value="viewer">Viewer</option></select>
                  <button onClick={() => run(() => removeTeamMember(m.userId))} className="text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button>
                </>
              )}
            </div>
          );
        })}
      </div>
      {pending && <div className="pointer-events-none fixed bottom-4 right-4 rounded-full bg-surface px-3 py-1.5 text-xs text-muted shadow-lg"><Loader2 className="inline h-3 w-3 animate-spin" /> …</div>}
    </div>
  );
}

function err(e?: string) {
  if (e === "no_user") return "No account found with that email — they need to sign up first.";
  if (e === "not_owner") return "Only the team owner can do that.";
  if (e === "exists") return "You're already in a team.";
  if (e === "upgrade") return "Teams are a Scout (club) feature.";
  return "Something went wrong.";
}
