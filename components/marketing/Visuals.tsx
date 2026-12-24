import { Link } from "@/i18n/navigation";

function tc(s: string) { return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()); }
const tone = (r: number) => (r >= 90 ? "amber" : r >= 80 ? "volt" : "azure");

/* FUT-style mini score card */
export function ScoreCardMini({ name, rating, pos, club, badge = "ELITE" }: { name: string; rating: number; pos: string; club: string; badge?: string }) {
  const t = tone(rating);
  const border = t === "amber" ? "border-amber/60" : t === "volt" ? "border-volt/50" : "border-azure/50";
  const num = t === "amber" ? "text-amber" : t === "volt" ? "text-volt" : "text-azure";
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className={`glow-volt relative mx-auto w-full max-w-[220px] overflow-hidden rounded-[1.4rem] border ${border} bg-gradient-to-b from-surface2 via-surface to-bg p-4`}>
      <div className="pointer-events-none absolute inset-0 animate-shimmer mix-blend-overlay" style={{ background: "linear-gradient(118deg, transparent 40%, rgb(var(--volt) / 0.28) 49%, rgb(var(--azure) / 0.28) 56%, transparent 66%)", backgroundSize: "260% 100%" }} />
      <div className="relative flex items-start justify-between">
        <div><div className={`num font-display text-5xl font-extrabold leading-none ${num}`}>{rating}</div><div className="mt-1 font-display text-xs font-bold text-fg">{pos}</div></div>
        <span className="tier tier-low">{badge}</span>
      </div>
      <div className="relative mx-auto mt-3 grid aspect-square w-[55%] place-items-center rounded-full bg-bg/50 font-display text-3xl font-extrabold text-muted ring-1 ring-line">{initials}</div>
      <div className="relative mt-3 text-center"><div className="truncate font-display text-base font-extrabold uppercase tracking-tight text-fg">{tc(name)}</div><div className="truncate text-[0.7rem] text-muted">{club}</div></div>
    </div>
  );
}

/* Illustrative growth + projection curve */
export function GrowthCurveViz({ caption }: { caption?: string }) {
  return (
    <div className="card-elevated rounded-3xl p-5 sm:p-6">
      <svg viewBox="0 0 520 300" className="w-full" role="img" aria-label="A rating rising from high school to professional with a projection band">
        <defs>
          <linearGradient id="gcv" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="rgb(var(--azure))" /><stop offset=".55" stopColor="rgb(var(--volt))" /><stop offset="1" stopColor="rgb(var(--amber))" /></linearGradient>
          <linearGradient id="gcf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgb(var(--volt))" stopOpacity=".26" /><stop offset="1" stopColor="rgb(var(--volt))" stopOpacity="0" /></linearGradient>
        </defs>
        <g stroke="rgb(var(--line))" strokeWidth="1"><line x1="40" y1="40" x2="40" y2="258" /><line x1="40" y1="258" x2="500" y2="258" /><line x1="40" y1="100" x2="500" y2="100" /><line x1="40" y1="160" x2="500" y2="160" /><line x1="40" y1="220" x2="500" y2="220" /></g>
        <g fill="rgb(var(--muted))" fontFamily="var(--font-sans)" fontSize="11"><text x="10" y="44">99</text><text x="10" y="104">80</text><text x="10" y="164">60</text><text x="10" y="224">40</text><text x="54" y="276">High school</text><text x="236" y="276">College</text><text x="430" y="276">Pro</text></g>
        <path d="M330 150 L430 70 L470 60 L470 130 L430 128 L330 176 Z" fill="url(#gcf)" />
        <path d="M60 212 L150 196 L240 150 L330 150" fill="none" stroke="url(#gcv)" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M330 150 L430 96 L470 92" fill="none" stroke="rgb(var(--volt))" strokeWidth="2.5" strokeDasharray="4 5" strokeLinecap="round" />
        <g fill="rgb(var(--fg))"><circle cx="60" cy="212" r="4" /><circle cx="150" cy="196" r="4" /><circle cx="240" cy="150" r="4" /><circle cx="330" cy="150" r="5" fill="rgb(var(--volt))" /></g>
      </svg>
      <p className="mt-2 text-xs text-muted">{caption ?? "How a rating builds and projects over time — illustrative."}</p>
    </div>
  );
}

/* Horizontal odds / probability bars */
export function OddsBars({ title, note, rows }: { title: string; note?: string; rows: { label: string; pct: number; color?: string }[] }) {
  return (
    <div className="card-elevated rounded-3xl p-6 sm:p-7">
      <h3 className="font-display text-lg font-bold">{title}</h3>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
      <div className="mt-5 space-y-4">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="mb-1.5 flex items-center justify-between text-sm"><span className="font-semibold">{r.label}</span><span className="num font-display font-bold" style={{ color: r.color ?? "rgb(var(--volt))" }}>{r.pct}%</span></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full" style={{ width: `${r.pct}%`, background: r.color ?? "rgb(var(--volt))" }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Live rankings snapshot */
export type SnapRow = { slug: string; name: string; pos: string; league: string; rating: number | null };
export function RankSnapshot({ title, rows, href = "/rankings" }: { title: string; rows: SnapRow[]; href?: string }) {
  const ratingCls = (v: number | null) => (v == null ? "text-muted" : v >= 95 ? "text-amber" : v >= 90 ? "text-volt" : "text-azure");
  return (
    <div className="card-elevated overflow-hidden rounded-3xl">
      <div className="flex items-center justify-between border-b border-line px-5 py-3"><h3 className="font-display text-base font-bold">{title}</h3><Link href={href} className="text-xs font-semibold text-volt hover:underline">View all →</Link></div>
      {rows.map((p, i) => (
        <Link key={p.slug + i} href={`/players/${p.slug}`} className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 border-b border-line px-5 py-2.5 last:border-0 hover:bg-surface2">
          <span className={`text-center font-display text-base font-extrabold ${i < 3 ? "text-amber" : "text-muted"}`}>{i + 1}</span>
          <span className="min-w-0"><span className="block truncate text-sm font-semibold">{tc(p.name)}</span><span className="block truncate text-xs text-muted">{p.pos} · {p.league}</span></span>
          <span className={`num font-display text-base font-extrabold ${ratingCls(p.rating)}`}>{p.rating != null ? p.rating.toFixed(1) : "—"}</span>
        </Link>
      ))}
    </div>
  );
}
