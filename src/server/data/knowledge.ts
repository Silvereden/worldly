import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Données précalculées par scripts/build-country-knowledge.mjs (src/data/countries/<ISO>.json).
export type HistEvent = { qid: string; title: string; type: string; start: number | null; end: number | null; description: string | null };
export type HistPerson = {
  qid: string;
  title: string;
  description: string | null;
  birth: number | null;
  death: number | null;
  nationalities: string[];
  foreign: boolean;
  image: string | null;
};
export type Chamber = { qid: string; name: string; wiki: string | null };
export type Politics = {
  legislatures: { qid: string; name: string; wiki: string | null; chambers: Chamber[] }[];
  headOfStateTitle: string | null;
  headOfGovernmentTitle: string | null;
};
export type CountryKnowledge = { iso: string; fetchedAt: string; historyArticle: string | null; politics: Politics; events: HistEvent[]; people: HistPerson[] };

export async function getKnowledge(iso: string): Promise<CountryKnowledge | null> {
  if (!/^[A-Z]{2}$/.test(iso)) return null;
  try {
    return JSON.parse(await readFile(join(process.cwd(), "src", "data", "countries", `${iso}.json`), "utf8"));
  } catch {
    return null; // pas encore calculé pour ce pays
  }
}
