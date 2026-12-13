import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { site } from "@/lib/config/site";
import { Logo } from "@/components/brand/Logo";

export function Footer() {
  const t = useTranslations();
  const year = new Date().getFullYear();
  const cols: { title: string; items: readonly { key: string; href: string }[] }[] = [
    { title: t("footer.product"), items: site.footer.product },
    { title: t("footer.useCases"), items: site.footer.useCases },
    { title: t("footer.company"), items: site.footer.company },
    { title: t("footer.legal"), items: site.footer.legal },
  ];

  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-muted">{t("footer.tagline")}</p>
          </div>
          {cols.map((col) => (
            <div key={col.title}>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">{col.title}</h4>
              <ul className="mt-3 space-y-2">
                {col.items.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="text-sm text-fg/80 transition-colors hover:text-volt">{t(`nav.${item.key}`)}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 border-t border-line pt-6">
          <p className="text-xs text-muted">{t("footer.disclaimer")}</p>
          <p className="mt-2 text-xs text-muted">© {year} {site.name}. {t("footer.rights")}</p>
        </div>
      </div>
    </footer>
  );
}
