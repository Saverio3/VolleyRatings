import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Search, TrendingUp, Gauge, Target, Scale, ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

export default function Home({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const t = useTranslations("home");

  const features = [
    { icon: Scale, title: t("feature1Title"), body: t("feature1Body") },
    { icon: Gauge, title: t("feature2Title"), body: t("feature2Body") },
    { icon: TrendingUp, title: t("feature3Title"), body: t("feature3Body") },
    { icon: Target, title: t("feature4Title"), body: t("feature4Body") },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-[-20%] h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-volt/10 blur-[120px]" />
          <div className="absolute right-[5%] top-[30%] h-[360px] w-[360px] rounded-full bg-azure/10 blur-[110px]" />
        </div>
        <div className="mx-auto max-w-content px-4 pb-16 pt-20 text-center sm:px-6 sm:pt-28">
          <span className="chip mx-auto mb-6 text-volt">{t("heroEyebrow")}</span>
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            {t("heroTitle")}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">{t("heroSub")}</p>

          <form action="/players" className="mx-auto mt-9 flex max-w-xl items-center gap-2 rounded-2xl border border-line bg-surface p-2 shadow-xl focus-within:border-volt/60">
            <Search className="ml-2 h-5 w-5 shrink-0 text-muted" />
            <input name="q" placeholder={t("heroSearchPlaceholder")} className="h-11 w-full bg-transparent text-fg placeholder:text-muted focus:outline-none" />
            <button type="submit" className="btn btn-primary h-11 px-5">{t("heroCtaPrimary")}</button>
          </form>

          <div className="mt-5">
            <Link href="/about" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-volt">
              {t("heroCtaSecondary")} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-wide px-4 py-16 sm:px-6">
        <h2 className="text-center font-display text-2xl font-bold sm:text-3xl">{t("featuresTitle")}</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="card card-hover p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-volt/12 text-volt">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-content px-4 pb-8 sm:px-6">
        <div className="card relative overflow-hidden p-10 text-center sm:p-14">
          <div className="pointer-events-none absolute inset-0 -z-10 opacity-50">
            <div className="absolute left-1/2 top-1/2 h-[300px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-volt/10 blur-[100px]" />
          </div>
          <h2 className="font-display text-3xl font-extrabold tracking-tight">{t("ctaTitle")}</h2>
          <p className="mx-auto mt-3 max-w-md text-muted">{t("ctaSub")}</p>
          <Link href="/signup" className="btn btn-primary mx-auto mt-7 h-12 px-7 text-base">{t("ctaButton")}</Link>
        </div>
      </section>
    </>
  );
}
