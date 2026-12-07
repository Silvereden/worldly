import data from "@/data/countries.json";
import type { RegionCode } from "@/i18n/fr";

export type CountryRef = {
  iso: string;
  qid: string;
  name: string;
  capitals: string[];
  capitalQuestion: boolean; // false = capitale au statut contesté (exclue du jeu, présentée avec son contexte)
  region: RegionCode;
  continent: string;
  note: string | null;
};

export const COUNTRIES = (data as unknown as CountryRef[]).slice().sort((a, b) => a.name.localeCompare(b.name, "fr"));

export const REGION_ORDER: RegionCode[] = [
  "north_africa", "sub_saharan_africa", "western_europe", "eastern_europe", "north_america", "central_america",
  "south_america", "middle_east", "east_asia", "south_asia", "southeast_asia", "central_asia", "oceania",
];

export function countryByIso(iso: string) {
  return COUNTRIES.find((c) => c.iso === iso.toUpperCase());
}

export const flagUrl = (iso: string) => `/flags/${iso.toLowerCase()}.svg`;

// ─── Noms traduits (6 langues de l'ONU, scripts/fetch-country-names.mjs) ───
import names from "@/data/country-names.json";
type Names = Record<string, { name: Record<string, string>; capital?: Record<string, string> }>;
const NAMES = names as Names;

/** Nom du pays dans la langue demandée (français par défaut). */
export function countryName(iso: string, lang: string): string {
  const c = countryByIso(iso);
  if (!c) return iso;
  return lang === "fr" ? c.name : NAMES[c.iso]?.name[lang] ?? c.name;
}

/** Capitale principale dans la langue demandée. */
export function capitalName(iso: string, lang: string): string {
  const c = countryByIso(iso);
  if (!c) return "";
  return lang === "fr" ? c.capitals[0] ?? "" : NAMES[c.iso]?.capital?.[lang] ?? c.capitals[0] ?? "";
}
