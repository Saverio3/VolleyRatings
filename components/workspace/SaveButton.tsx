"use client";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { toggleSavePlayer } from "@/lib/actions/workspace";

export function SaveButton({
  slug, initialSaved = false, variant = "icon",
}: { slug: string; initialSaved?: boolean; variant?: "icon" | "full" }) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, start] = useTransition();
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);

  function onClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setErr(null);
    start(async () => {
      const r = await toggleSavePlayer(slug);
      if (r.ok) setSaved(!!r.saved);
      else if (r.error === "auth") router.push("/login");
      else if (r.error === "limit") setErr("Free plan saves 25 players. Upgrade for unlimited.");
    });
  }

  const Icon = pending ? Loader2 : saved ? BookmarkCheck : Bookmark;
  if (variant === "full") {
    return (
      <button onClick={onClick} className={`btn h-10 px-4 text-sm ${saved ? "btn-primary" : "btn-ghost"}`} title={err ?? ""}>
        <Icon className={`h-4 w-4 ${pending ? "animate-spin" : ""}`} /> {saved ? "Saved" : "Save player"}
      </button>
    );
  }
  return (
    <button onClick={onClick} aria-label={saved ? "Saved" : "Save"} title={err ?? (saved ? "Saved" : "Save")}
      className={`grid h-8 w-8 place-items-center rounded-lg border border-line transition-colors hover:border-volt/50 ${saved ? "text-volt" : "text-muted"}`}>
      <Icon className={`h-4 w-4 ${pending ? "animate-spin" : ""}`} />
    </button>
  );
}
