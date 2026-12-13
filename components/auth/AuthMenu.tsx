"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { LayoutDashboard, User, LogOut, ChevronDown } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/client";

const configured = !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function AuthMenu({ stacked = false }: { stacked?: boolean }) {
  const t = useTranslations("nav");
  const router = useRouter();
  const [email, setEmail] = useState<string | null | undefined>(undefined); // undefined = unknown yet
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!configured) { setEmail(null); return; }
    const sb = createBrowserSupabase();
    sb.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setEmail(s?.user?.email ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  async function signOut() {
    if (configured) await createBrowserSupabase().auth.signOut();
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  // logged out (or auth not configured yet) → show login / signup
  if (!email) {
    return stacked ? (
      <div className="flex gap-2 border-t border-line pt-3">
        <Link href="/login" className="btn btn-ghost h-10 flex-1 text-sm">{t("login")}</Link>
        <Link href="/signup" className="btn btn-primary h-10 flex-1 text-sm">{t("signup")}</Link>
      </div>
    ) : (
      <div className="flex items-center gap-2 max-sm:hidden">
        <Link href="/login" className="btn btn-ghost h-9 px-3 text-sm">{t("login")}</Link>
        <Link href="/signup" className="btn btn-primary h-9 px-4 text-sm">{t("signup")}</Link>
      </div>
    );
  }

  if (stacked) {
    return (
      <div className="flex flex-col gap-1 border-t border-line pt-3">
        <Link href="/dashboard" className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-surface2">{t("dashboard")}</Link>
        <Link href="/account" className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-surface2">Account</Link>
        <button onClick={signOut} className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-danger hover:bg-surface2">Sign out</button>
      </div>
    );
  }

  return (
    <div className="relative max-sm:hidden">
      <button onClick={() => setOpen((o) => !o)} className="btn btn-ghost h-9 gap-1.5 px-3 text-sm">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-volt/15 text-xs font-bold text-volt">
          {email[0]?.toUpperCase()}
        </span>
        <ChevronDown className="h-3.5 w-3.5" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-11 z-50 w-48 overflow-hidden rounded-xl border border-line bg-surface shadow-xl">
            <div className="truncate border-b border-line px-3 py-2 text-xs text-muted">{email}</div>
            <Link href="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-surface2"><LayoutDashboard className="h-4 w-4" /> {t("dashboard")}</Link>
            <Link href="/account" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-surface2"><User className="h-4 w-4" /> Account</Link>
            <button onClick={signOut} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-danger hover:bg-surface2"><LogOut className="h-4 w-4" /> Sign out</button>
          </div>
        </>
      )}
    </div>
  );
}
