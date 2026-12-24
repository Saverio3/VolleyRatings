/**
 * Resolve a country name OR code to an ISO 3166-1 alpha-2 code (lowercase)
 * for the self-hosted `flag-icons` set. Returns null for unknowns and
 * supranational entries (e.g. "Europe", "World") so the UI can fall back.
 */
const NAME_TO_ISO: Record<string, string> = {
  italy: "it", poland: "pl", turkey: "tr", türkiye: "tr", "united states": "us", usa: "us", "u.s.a.": "us",
  brazil: "br", serbia: "rs", france: "fr", germany: "de", japan: "jp", china: "cn", "p.r. china": "cn",
  russia: "ru", "russian federation": "ru", netherlands: "nl", "the netherlands": "nl", belgium: "be",
  argentina: "ar", canada: "ca", sweden: "se", slovenia: "si", iran: "ir", estonia: "ee", mali: "ml",
  gambia: "gm", bulgaria: "bg", "dominican republic": "do", thailand: "th", "south korea": "kr", korea: "kr",
  "republic of korea": "kr", ukraine: "ua", croatia: "hr", greece: "gr", spain: "es", portugal: "pt",
  romania: "ro", czechia: "cz", "czech republic": "cz", slovakia: "sk", switzerland: "ch", austria: "at",
  finland: "fi", denmark: "dk", norway: "no", hungary: "hu", "puerto rico": "pr", cuba: "cu", mexico: "mx",
  peru: "pe", colombia: "co", chile: "cl", montenegro: "me", "north macedonia": "mk", macedonia: "mk",
  "bosnia and herzegovina": "ba", azerbaijan: "az", kazakhstan: "kz", belarus: "by", egypt: "eg",
  tunisia: "tn", cameroon: "cm", kenya: "ke", nigeria: "ng", australia: "au", "new zealand": "nz",
  "united kingdom": "gb", "great britain": "gb", england: "gb-eng", ireland: "ie", israel: "il",
  "chinese taipei": "tw", taiwan: "tw", "hong kong": "hk", vietnam: "vn", philippines: "ph", indonesia: "id",
  india: "in", latvia: "lv", lithuania: "lt", georgia: "ge", armenia: "am", "trinidad and tobago": "tt",
  venezuela: "ve", uruguay: "uy", "costa rica": "cr", "puerto-rico": "pr", moldova: "md", algeria: "dz",
};

const SUPRA = new Set(["europe", "world", "international", "cev", "fivb", "earth", ""]);

export function toISO2(country?: string | null): string | null {
  if (!country) return null;
  const c = country.trim();
  if (!c) return null;
  const lower = c.toLowerCase();
  if (SUPRA.has(lower)) return null;
  if (/^[a-z]{2}$/i.test(c)) return c.toLowerCase(); // already a 2-letter code
  return NAME_TO_ISO[lower] ?? null;
}
