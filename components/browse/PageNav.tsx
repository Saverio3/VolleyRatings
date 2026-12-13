"use client";
import { useRouter, usePathname } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function PageNav({ page, pageSize, total }: { page: number; pageSize: number; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;

  const go = (p: number) => {
    const next = new URLSearchParams(sp.toString());
    next.set("page", String(p));
    router.push(`${pathname}?${next.toString()}`);
  };
  const btn = "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-line px-2 text-sm font-medium disabled:opacity-40 hover:border-volt/50";

  return (
    <div className="flex items-center justify-center gap-1.5">
      <button className={btn} disabled={page <= 1} onClick={() => go(page - 1)} aria-label="Previous">
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="px-3 text-sm text-muted tabular-nums">Page {page} of {pages}</span>
      <button className={btn} disabled={page >= pages} onClick={() => go(page + 1)} aria-label="Next">
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
