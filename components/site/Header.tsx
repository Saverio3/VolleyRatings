"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Menu, X, Search } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { site } from "@/lib/config/site";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function Header() {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-wide items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="shrink-0"><Logo /></Link>

        <nav className="ml-4 hidden items-center gap-1 lg:flex">
          {site.nav.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface2 hover:text-fg">
              {t(item.key)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link href="/players" aria-label={t("search")} className="btn btn-ghost h-9 w-9 p-0 sm:w-auto sm:px-3">
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline text-sm text-muted">{t("search")}</span>
          </Link>
          <LanguageSwitcher />
          <ThemeToggle />
          <Link href="/login" className="btn btn-ghost h-9 px-3 text-sm max-sm:hidden">{t("login")}</Link>
          <Link href="/signup" className="btn btn-primary h-9 px-4 text-sm max-sm:hidden">{t("signup")}</Link>
          <button onClick={() => setOpen((o) => !o)} className="btn btn-ghost h-9 w-9 p-0 lg:hidden" aria-label="Menu">
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-surface lg:hidden animate-fade-in">
          <nav className="mx-auto flex max-w-wide flex-col px-4 py-3">
            {site.nav.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-surface2 hover:text-fg">
                {t(item.key)}
              </Link>
            ))}
            <div className="mt-2 flex gap-2 border-t border-line pt-3">
              <Link href="/login" onClick={() => setOpen(false)} className="btn btn-ghost h-10 flex-1 text-sm">{t("login")}</Link>
              <Link href="/signup" onClick={() => setOpen(false)} className="btn btn-primary h-10 flex-1 text-sm">{t("signup")}</Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
