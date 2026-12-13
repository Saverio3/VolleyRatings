import { defineRouting } from "next-intl/routing";

/** Supported locales. Add one by dropping a messages/<code>.json file and listing it here. */
export const locales = ["en", "fr", "it", "pl", "sr", "el", "tr"] as const;
export type Locale = (typeof locales)[number];

export const localeNames: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  it: "Italiano",
  pl: "Polski",
  sr: "Srpski",
  el: "Ελληνικά",
  tr: "Türkçe",
};

export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  // English served at "/", others at "/it", "/tr" … — best for SEO.
  localePrefix: "as-needed",
});
