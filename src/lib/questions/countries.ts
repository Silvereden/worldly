import data from "@/data/countries.json";
import { pick, shuffle, withChoices } from "../random";
import type { Question } from "../types";

export type Country = {
  iso: string;
  qid: string;
  name: string;
  capitals: string[];
  capitalQuestion: boolean;
  continent: string;
  population: number;
  region: string;
  tier: number;
  note: string | null;
};

export const COUNTRIES = data as Country[];

/**
 * Choisit un pays adapté au niveau. Les pays sont classés de 1 (très connu) à 5 (peu connu) :
 * à partir du niveau 4, on vise les pays les moins connus ; une question sur dix seulement est une révision plus facile.
 */
function pickCountry(pool: Country[], level: number, avoid: Set<string>, prefix: string) {
  const fresh = pool.filter((c) => !avoid.has(prefix + c.iso));
  const usable = fresh.length ? fresh : pool;
  const target = (c: Country) => (level >= 5 ? c.tier === 5 : level === 4 ? c.tier >= 4 : c.tier === level);
  const exact = usable.filter(target);
  const easier = usable.filter((c) => c.tier < level);
  const source = exact.length && (Math.random() < 0.9 || !easier.length) ? exact : easier.length ? easier : usable;
  return pick(source);
}

/**
 * Leurres, de plus en plus proches de la bonne réponse :
 * niveau 1 au hasard, niveaux 2-3 du même continent, niveaux 4-5 de la même région (voisins, faciles à confondre).
 */
function distractorPool(target: Country, pool: Country[], level: number) {
  const others = pool.filter((c) => c.iso !== target.iso);
  if (level >= 4) {
    const region = others.filter((c) => c.region === target.region);
    if (region.length >= 3) return shuffle(region);
  }
  if (level >= 2) {
    const same = others.filter((c) => c.continent === target.continent);
    if (same.length >= 3) return shuffle(same);
  }
  return shuffle(others.filter((c) => c.tier <= Math.max(3, level + 1)));
}

const wikidata = (c: Country) => ({ label: "Wikidata", url: `https://www.wikidata.org/wiki/${c.qid}` });

export function capitalQuestion(level: number, avoid: Set<string>): Question {
  const pool = COUNTRIES.filter((c) => c.capitalQuestion);
  const c = pickCountry(pool, level, avoid, "capital:");
  const answer = c.capitals[0];
  // À partir du niveau 3, une fois sur deux la question est inversée : on donne la capitale, il faut trouver le pays.
  if (level >= 3 && c.capitals.length === 1 && Math.random() < 0.5) {
    const { choices, answerIndex } = withChoices(c.name, distractorPool(c, pool, level).map((o) => o.name));
    return {
      ref: "capital:" + c.iso,
      category: "capitals",
      level,
      prompt: "Cette ville est la capitale de quel pays ?",
      subject: answer,
      choices,
      answerIndex,
      explanation: c.note ?? `${answer} est la capitale de ce pays : ${c.name}, en ${c.continent}.`,
      source: wikidata(c),
    };
  }
  const distractors = distractorPool(c, pool, level)
    .map((o) => o.capitals[0])
    .filter((cap) => !c.capitals.includes(cap));
  const { choices, answerIndex } = withChoices(answer, distractors);
  return {
    ref: "capital:" + c.iso,
    category: "capitals",
    level,
    prompt: "Quelle est la capitale de ce pays ?",
    subject: c.name,
    choices,
    answerIndex,
    explanation: c.note ?? `${c.name} se trouve en ${c.continent}. Sa capitale est ${answer}.`,
    source: wikidata(c),
  };
}

export function flagQuestion(level: number, avoid: Set<string>): Question {
  const c = pickCountry(COUNTRIES, level, avoid, "flag:");
  const distractors = distractorPool(c, COUNTRIES, level).map((o) => o.name);
  const { choices, answerIndex } = withChoices(c.name, distractors);
  return {
    ref: "flag:" + c.iso,
    category: "flags",
    level,
    prompt: "À quel pays appartient ce drapeau ?",
    flagIso: c.iso.toLowerCase(),
    choices,
    answerIndex,
    explanation: `C'est le drapeau de ce pays : ${c.name}, en ${c.continent}.`,
    source: wikidata(c),
  };
}
