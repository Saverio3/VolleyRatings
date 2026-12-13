import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/site/Prose";
import { Logo, LogoMark } from "@/components/brand/Logo";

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
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-center rounded-2xl bg-navy p-8"><Logo tone="dark" /></div>
          <div className="flex items-center justify-center rounded-2xl bg-white p-8"><Logo tone="light" /></div>
        </div>
        <p className="mt-4 text-sm text-muted">Keep clear space around the mark. Don't recolour or stretch it. The mark sits on a white tile so it stays legible on any background.</p>
      </section>

      <section className="mt-6 card rounded-3xl p-8">
        <h2 className="mb-4 font-display text-lg font-bold">Mark only</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-center justify-center rounded-2xl bg-white p-10"><LogoMark plain className="h-20 w-20" /></div>
          <div className="flex items-center justify-center rounded-2xl bg-navy p-10"><LogoMark className="h-20 w-20" /></div>
        </div>
        <p className="mt-4 text-sm text-muted">Use the plain mark where space is tight — app icon, avatar, favicon. On dark or photographic backgrounds use the white-tile version (right).</p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <a href="/vr-mark-plain.svg" download className="btn btn-ghost h-9 px-4">Download mark (SVG)</a>
          <a href="/vr-mark.svg" download className="btn btn-ghost h-9 px-4">Download tile (SVG)</a>
        </div>
      </section>

      <section className="mt-6 card rounded-3xl p-8">
        <h2 className="mb-4 font-display text-lg font-bold">Banners</h2>
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl ring-1 ring-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/banner-x.png" alt="VolleyRatings X header" className="w-full" />
          </div>
          <div className="overflow-hidden rounded-2xl ring-1 ring-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/og-image.png" alt="VolleyRatings social card" className="w-full" />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <a href="/banner-x.png" download className="btn btn-ghost h-9 px-4">X header 1500×500</a>
          <a href="/og-image.png" download className="btn btn-ghost h-9 px-4">Social card 1200×630</a>
        </div>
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
