import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/site/Prose";
import { Logo } from "@/components/brand/Logo";

export const metadata: Metadata = { title: "Brand — VolleyRatings", description: "VolleyRatings brand assets, logo and colour palette." };

const swatches = [
  { name: "Volt", hex: "#22E07A", var: "--volt" },
  { name: "Azure", hex: "#3884FF", var: "--azure" },
  { name: "Navy", hex: "#141B30", var: "--navy" },
  { name: "Amber", hex: "#FFB836", var: "--amber" },
  { name: "Danger", hex: "#FF5A70", var: "--danger" },
];

export default function BrandPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div className="mx-auto max-w-content px-4 py-14 sm:px-6">
      <PageHeader title="Brand" lead="The VolleyRatings mark, colours and a few simple rules." />

      <section className="card rounded-3xl p-8">
        <h2 className="mb-4 font-display text-lg font-bold">Logo</h2>
        <div className="flex flex-wrap items-center gap-8">
          <div className="rounded-2xl bg-navy p-8"><Logo /></div>
          <div className="rounded-2xl bg-white p-8"><Logo /></div>
        </div>
        <p className="mt-4 text-sm text-muted">Keep clear space around the mark. Don't recolour the V or stretch it. On photography, use the version on a solid navy chip.</p>
      </section>

      <section className="mt-6 card rounded-3xl p-8">
        <h2 className="mb-4 font-display text-lg font-bold">Palette</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {swatches.map((s) => (
            <div key={s.name}>
              <div className="h-20 w-full rounded-xl ring-1 ring-line" style={{ background: s.hex }} />
              <div className="mt-2 text-sm font-medium">{s.name}</div>
              <div className="font-mono text-xs text-muted">{s.hex}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 card rounded-3xl p-8">
        <h2 className="mb-2 font-display text-lg font-bold">Typography</h2>
        <p className="font-display text-3xl font-extrabold">Sora — display</p>
        <p className="mt-2 text-lg">Inter — body text</p>
        <p className="mt-2 font-mono">JetBrains Mono — numbers & data</p>
      </section>
    </div>
  );
}
