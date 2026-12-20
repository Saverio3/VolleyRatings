import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

type CTA = { href: string; label: string };
export function MarketingHero({
  eyebrow, title, lead, primary, secondary, stats,
}: {
  eyebrow: string; title: string; lead: string;
  primary?: CTA; secondary?: CTA; stats?: { value: string; label: string }[];
}) {
  return (
    <section className="court-bg relative overflow-hidden border-b border-line">
      <div className="pointer-events-none absolute inset-0 -z-10 grid-lines opacity-40" />
      <div className="pointer-events-none absolute left-[-8%] top-[-30%] -z-10 h-[460px] w-[640px] rounded-full bg-volt/10 blur-[130px]" />
      <div className="pointer-events-none absolute right-[-6%] top-[0%] -z-10 h-[360px] w-[360px] rounded-full bg-azure/10 blur-[120px]" />
      <div className="mx-auto max-w-wide px-4 py-16 sm:px-6 sm:py-20">
        <span className="chip text-volt"><span className="h-1.5 w-1.5 rounded-full bg-volt" /> {eyebrow}</span>
        <h1 className="mt-5 max-w-3xl font-display text-[2.4rem] font-extrabold leading-[1.02] tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{lead}</p>
        {(primary || secondary) && (
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {primary && <Link href={primary.href} className="btn btn-primary btn-lg">{primary.label} <ArrowRight className="h-4 w-4" /></Link>}
            {secondary && <Link href={secondary.href} className="btn btn-outline btn-lg">{secondary.label}</Link>}
          </div>
        )}
        {stats && stats.length > 0 && (
          <div className="mt-10 flex flex-wrap gap-x-10 gap-y-5 border-t border-line pt-6">
            {stats.map((s) => (
              <div key={s.label} className="stat">
                <span className="stat-value text-2xl text-volt sm:text-3xl">{s.value}</span>
                <span className="stat-label mt-1">{s.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function FeatureCard({ icon: Icon, title, body }: { icon: any; title: string; body: string }) {
  return (
    <div className="card-elevated hover-lift p-6">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-volt/12 text-volt"><Icon className="h-5 w-5" /></div>
      <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
    </div>
  );
}
