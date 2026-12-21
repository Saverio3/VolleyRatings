"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { Menu, X, Search } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { site } from "@/lib/config/site";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { AuthMenu } from "@/components/auth/AuthMenu";

export function Header() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => pathname?.includes(href);

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-wide items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="shrink-0" aria-label="VolleyRatings home"><Logo className="[&_svg]:h-8 [&_svg]:w-8" /></Link>

        <nav className="ml-3 hidden items-center gap-0.5 lg:flex">
          {site.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive(item.href) ? "bg-surface2 text-fg" : "text-muted hover:bg-surface2 hover:text-fg"
              }`}
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link href="/players" aria-label={t("search")} className="btn btn-outline h-9 w-9 p-0 sm:w-auto sm:px-3">
            <Search className="h-4 w-4" />
            <span className="hidden text-sm text-muted sm:inline">Search</span>
          </Link>
          <span className="hidden sm:inline-flex"><LanguageSwitcher /></span>
          <span className="hidden sm:inline-flex"><ThemeToggle /></span>
          <AuthMenu />
          <button onClick={() => setOpen((o) => !o)} className="btn btn-outline h-9 w-9 p-0 lg:hidden" aria-label="Menu">
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="animate-fade-in border-t border-line bg-surface lg:hidden">
          <nav className="mx-auto flex max-w-wide flex-col px-4 py-3">
            {site.nav.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`rounded-lg px-3 py-2.5 text-sm font-medium ${isActive(item.href) ? "bg-surface2 text-fg" : "text-muted hover:bg-surface2 hover:text-fg"}`}>
                {t(item.key)}
              </Link>
            ))}
            <div className="mt-2"><AuthMenu stacked /></div>
            <div className="mt-3 flex items-center gap-3 border-t border-line pt-3">
              <ThemeToggle />
              <LanguageSwitcher />
              <span className="text-xs text-muted">Theme &amp; language</span>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
