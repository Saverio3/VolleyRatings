"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Loader2, Mail } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { createBrowserSupabase } from "@/lib/supabase/client";

const configured = !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const router = useRouter();
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  const isSignup = mode === "signup";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!configured) { setMsg({ kind: "error", text: "Authentication isn't configured yet. Add Supabase keys to enable sign-in." }); return; }
    setBusy(true);
    const sb = createBrowserSupabase();
    try {
      if (isSignup) {
        const { error } = await sb.auth.signUp({
          email, password,
          options: { data: { full_name: name, locale }, emailRedirectTo: `${location.origin}/auth/callback` },
        });
        if (error) throw error;
        setMsg({ kind: "ok", text: "Check your email to confirm your account, then sign in." });
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err: any) {
      setMsg({ kind: "error", text: err?.message ?? "Something went wrong." });
    } finally { setBusy(false); }
  }

  async function magicLink() {
    setMsg(null);
    if (!configured) { setMsg({ kind: "error", text: "Authentication isn't configured yet." }); return; }
    if (!email) { setMsg({ kind: "error", text: "Enter your email first." }); return; }
    setBusy(true);
    try {
      const { error } = await createBrowserSupabase().auth.signInWithOtp({
        email, options: { emailRedirectTo: `${location.origin}/auth/callback`, data: { locale } },
      });
      if (error) throw error;
      setMsg({ kind: "ok", text: "Magic link sent — check your inbox." });
    } catch (err: any) {
      setMsg({ kind: "error", text: err?.message ?? "Couldn't send the link." });
    } finally { setBusy(false); }
  }

  const input = "h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-volt";

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-8 flex justify-center"><Logo /></div>
      <div className="card-elevated ring-gradient glow-volt rounded-3xl p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold">{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-1 text-sm text-muted">
          {isSignup ? "Free forever to browse every rating." : "Sign in to your scouting workspace."}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-3">
          {isSignup && (
            <input className={input} placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          )}
          <input className={input} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          <input className={input} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={isSignup ? "new-password" : "current-password"} required minLength={8} />

          {msg && (
            <p className={`rounded-lg px-3 py-2 text-sm ${msg.kind === "error" ? "bg-danger/10 text-danger" : "bg-volt/10 text-volt"}`}>{msg.text}</p>
          )}

          <button type="submit" disabled={busy} className="btn btn-primary h-11 w-full text-sm">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSignup ? "Create account" : "Sign in"}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
        <button onClick={magicLink} disabled={busy} className="btn btn-ghost h-11 w-full text-sm"><Mail className="h-4 w-4" /> Email me a magic link</button>

        <p className="mt-6 text-center text-sm text-muted">
          {isSignup ? "Already have an account? " : "New to VolleyRatings? "}
          <Link href={isSignup ? "/login" : "/signup"} className="font-medium text-volt hover:underline">
            {isSignup ? "Sign in" : "Create one"}
          </Link>
        </p>
      </div>
    </div>
  );
}
