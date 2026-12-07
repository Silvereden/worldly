import pack from "@/data/game-politics.json";
import { pick, shuffle, withChoices } from "../random";
import type { Question } from "../types";
import { COUNTRIES } from "./countries";

// « Comment s'appelle le parlement de ce pays ? » d'après Wikidata (npm run data:knowledge puis npm run game:packs).
type P = { iso: string; name: string; chambers: string[]; wiki: string | null };
const PARLIAMENTS = (pack as { parliaments: P[] }).parliaments;
const tierOf = new Map(COUNTRIES.map((c) => [c.iso, c.tier]));
const nameOf = new Map(COUNTRIES.map((c) => [c.iso, c.name]));

export function parliamentQuestion(level: number, avoid: Set<string>): Question | null {
  // Noms génériques (« Parlement de … », « Assemblée nationale ») exclus : ils rendraient la question triviale ou ambiguë
  const distinct = PARLIAMENTS.filter((p) => !/^(parlement|assemblée nationale|assemblée)\b/i.test(p.name));
  const usable = distinct.filter((p) => !avoid.has("parliament:" + p.iso) && (tierOf.get(p.iso) ?? 5) <= Math.max(2, level + 1));
  if (usable.length < 1 || distinct.length < 4) return null;
  const p = pick(usable);
  const { choices, answerIndex } = withChoices(p.name, shuffle(distinct.filter((x) => x.iso !== p.iso && x.name !== p.name)).map((x) => x.name));
  const chambers = p.chambers.length > 1 ? ` Il compte deux chambres : ${p.chambers.join(" et ")}.` : p.chambers.length === 1 ? " Il ne compte qu'une chambre." : "";
  return {
    ref: "parliament:" + p.iso,
    category: "politics",
    level,
    prompt: "Comment s'appelle le parlement de ce pays ?",
    subject: nameOf.get(p.iso) ?? p.iso,
    flagIso: p.iso.toLowerCase(),
    choices,
    answerIndex,
    explanation: `Le parlement (pays : ${nameOf.get(p.iso)}) s'appelle ${p.name}.${chambers}`,
    source: p.wiki ? { label: "Wikipédia", url: "https://fr.wikipedia.org/wiki/" + encodeURIComponent(p.wiki.replace(/ /g, "_")) } : undefined,
  };
}
