"use client";

import { useState, useRef, useEffect } from "react";
import { useLocale } from "next-intl";
import { Globe, Check } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { locales, localeNames, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function pick(l: Locale) {
    router.replace(pathname, { locale: l });
    setOpen(false);
  }

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-label="Change language" className="btn btn-ghost h-9 gap-1.5 px-2.5 text-sm">
        <Globe className="h-4 w-4" />
        <span className="hidden sm:inline uppercase">{locale}</span>
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-44 overflow-hidden rounded-xl border border-line bg-surface shadow-xl z-50 animate-fade-in">
          {locales.map((l) => (
            <button
              key={l}
              onClick={() => pick(l)}
              className={cn(
                "flex w-full items-center justify-between px-3.5 py-2 text-sm hover:bg-surface2",
                l === locale && "text-volt"
              )}
            >
              {localeNames[l]}
              {l === locale && <Check className="h-3.5 w-3.5" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
