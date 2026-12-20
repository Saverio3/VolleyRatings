import { Link } from "@/i18n/navigation";
import { Lock } from "lucide-react";

export function Upsell({ feature, tier, children }: { feature: string; tier: "Pro" | "Club"; children?: React.ReactNode }) {
  return (
    <div className="card-elevated flex flex-col items-center gap-3 rounded-3xl border-dashed px-6 py-16 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber/15"><Lock className="h-6 w-6 text-amber" /></div>
      <h2 className="font-display text-xl font-bold">{feature} is a {tier} feature</h2>
      {children ?? <p className="max-w-md text-muted">Upgrade to unlock {feature.toLowerCase()} and the rest of the {tier} scouting toolkit.</p>}
      <Link href="/pricing" className="btn btn-primary mt-2 h-10 px-5 text-sm">See {tier} plans</Link>
    </div>
  );
}
