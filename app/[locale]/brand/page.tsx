import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/site/Prose";
import { Logo, LogoMark } from "@/components/brand/Logo";

export const metadata: Metadata = { title: "Brand — VolleyRatings", description: "VolleyRatings brand assets, logo and colour palette." };

const swatches = [
  { name: "Volt", hex: "#22E07A" },
  { name: "Azure", hex: "#3884FF" },
  { name: "Navy", hex: "#141B30" },
  { name: "Amber", hex: "#FFB836" },
  { name: "Danger", hex: "#FF5A70" },
];

export default function BrandPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div className="mx-auto max-w-content px-4 py-14 sm:px-6">
      <PageHeader title="Brand" lead="The VolleyRatings mark, colours and a few simple rules." />

      <section className="card-elevated rounded-3xl p-8">
        <h2 className="mb-4 font-display text-lg font-bold">Logo</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-center rounded-2xl bg-navy p-8 text-white"><Logo className="[&_span]:text-white" /></div>
          <div className="flex items-center justify-center rounded-2xl bg-white p-8"><span className="inline-flex items-center gap-2"><LogoMark className="h-8 w-8 text-navy" /><span className="font-display text-[1.3rem] font-extrabold tracking-tight text-navy">Volley<span className="!text-volt">Ratings</span></span></span></div>
        </div>
        <p className="mt-4 text-sm text-muted">The mark is transparent and adapts to its background — light on dark surfaces, navy on light. Keep clear space around it; don&apos;t recolour the ball or stretch it.</p>
      </section>

      <section className="mt-6 card-elevated rounded-3xl p-8">
        <h2 className="mb-4 font-display text-lg font-bold">Mark only</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-center rounded-2xl bg-white p-10"><LogoMark className="h-20 w-20 text-navy" /></div>
          <div className="flex items-center justify-center rounded-2xl bg-navy p-10"><LogoMark className="h-20 w-20 text-white" /></div>
        </div>
        <p className="mt-4 text-sm text-muted">Use the mark where space is tight — app icon, avatar, favicon. The monogram takes the foreground colour; the ball stays volt-green.</p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <a href="/vr-mark-plain.svg" download className="btn btn-outline h-9 px-4">Download mark (SVG)</a>
        </div>
      </section>

      <section className="mt-6 card-elevated rounded-3xl p-8">
        <h2 className="mb-4 font-display text-lg font-bold">Palette</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {swatches.map((s) => (
            <div key={s.name}>
              <div className="h-20 w-full rounded-xl ring-1 ring-line" style={{ background: s.hex }} />
              <div className="mt-2 text-sm font-medium">{s.name}</div>
              <div className="num text-xs text-muted">{s.hex}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 card-elevated rounded-3xl p-8">
        <h2 className="mb-2 font-display text-lg font-bold">Typography</h2>
        <p className="font-display text-3xl font-extrabold">Archivo — display</p>
        <p className="mt-2 text-lg">Inter — body text</p>
        <p className="num mt-2">JetBrains Mono — numbers &amp; data</p>
      </section>
    </div>
  );
}
