import "server-only";
import { cacheLife } from "next/cache";
import { getJson } from "./http";

// Banque mondiale, API des indicateurs (licence CC BY 4.0). Une requête par indicateur pour tous les pays,
// en demandant la valeur non vide la plus récente (mrnev=1), avec son année.
export const INDICATORS = {
  population: { code: "SP.POP.TOTL", label: "Population" },
  gdp: { code: "NY.GDP.MKTP.CD", label: "PIB (dollars courants)" },
  gdpPerCapita: { code: "NY.GDP.PCAP.CD", label: "PIB par habitant (dollars courants)" },
  lifeExpectancy: { code: "SP.DYN.LE00.IN", label: "Espérance de vie à la naissance" },
} as const;
export type IndicatorKey = keyof typeof INDICATORS;
export type IndicatorValue = { value: number; year: number; url: string };

type WbRow = { country: { id: string }; date: string; value: number | null };

export async function getIndicators(): Promise<Record<IndicatorKey, Record<string, IndicatorValue>>> {
  "use cache";
  cacheLife("days");
  const out = {} as Record<IndicatorKey, Record<string, IndicatorValue>>;
  const keys = Object.keys(INDICATORS) as IndicatorKey[];
  // Les 4 indicateurs en parallèle (l'API de la Banque mondiale le supporte sans difficulté).
  const responses = await Promise.all(
    keys.map((key) => getJson<[unknown, WbRow[] | null]>(`https://api.worldbank.org/v2/country/all/indicator/${INDICATORS[key].code}?format=json&mrnev=1&per_page=400`)),
  );
  for (const [i, key] of keys.entries()) {
    const code = INDICATORS[key].code;
    const [, rows] = responses[i];
    out[key] = {};
    for (const r of rows ?? []) {
      if (r.value === null || !/^[A-Z]{2}$/.test(r.country.id)) continue;
      out[key][r.country.id] = {
        value: r.value,
        year: Number(r.date),
        url: `https://donnees.banquemondiale.org/indicateur/${code}?locations=${r.country.id}`,
      };
    }
  }
  return out;
}
