"use client";
import { useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Check, X, Loader2 } from "lucide-react";
import { resolveCorrection } from "@/lib/actions/admin";

export function CorrectionRow({ c }: { c: any }) {
  const [busy, start] = useTransition();
  const router = useRouter();
  const act = (status: "applied" | "rejected") => start(async () => { await resolveCorrection(c.id, status); router.refresh(); });

  return (
    <div className="flex items-start justify-between gap-3 border-t border-line px-4 py-3 text-sm">
      <div className="min-w-0">
        <div className="font-medium">{c.field ?? "general"} {c.suggested_value ? `→ ${c.suggested_value}` : ""}</div>
        {c.message && <div className="text-muted">{c.message}</div>}
        <div className="mt-0.5 text-xs text-muted">{c.reporter_email ?? "anon"} · {new Date(c.created_at).toLocaleDateString()}</div>
      </div>
      <div className="flex shrink-0 gap-1.5">
        <button onClick={() => act("applied")} disabled={busy} className="grid h-8 w-8 place-items-center rounded-lg border border-line text-volt hover:border-volt/50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
        </button>
        <button onClick={() => act("rejected")} disabled={busy} className="grid h-8 w-8 place-items-center rounded-lg border border-line text-danger hover:border-danger/50">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
