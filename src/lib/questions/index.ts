import { BAC_BANK } from "@/data/bac-bank";
import { BANK, wikiUrl } from "@/data/bank";
import { POLITICS_BANK } from "@/data/politics-bank";
import { parliamentQuestion } from "./politics";
import { pick, withChoices } from "../random";
import { isBac, type BacCategory, type Category, type Question } from "../types";
import { capitalQuestion, flagQuestion } from "./countries";
import { mathQuestion } from "./math";
import { leaderQuestion } from "./leaders";
import { animalQuestion } from "./animals";

function bankQuestion(category: "sciences" | "culture" | "politics", level: number, avoid: Set<string>): Question {
  const all = [...BANK, ...POLITICS_BANK].filter((b) => b.category === category);
  // Même niveau si possible, sinon le niveau le plus proche.
  const byDistance = [0, 1, 2, 3, 4].flatMap((d) => [level - d, level + d]);
  let pool: typeof all = [];
  for (const l of byDistance) {
    pool = all.filter((b) => b.level === l && !avoid.has("q:" + b.id));
    if (pool.length) break;
  }
  if (!pool.length) pool = all.filter((b) => b.level === level);
  const b = pick(pool);
  const { choices, answerIndex } = withChoices(b.answer, b.wrong);
  return {
    ref: "q:" + b.id,
    category,
    level: b.level,
    prompt: b.prompt,
    choices,
    answerIndex,
    explanation: b.explanation,
    source: { label: "Wikipédia", url: wikiUrl(b.source) },
  };
}

/** Révisions du bac : toutes les questions sont de niveau lycée (4) ou terminale exigeante (5). */
function bacQuestion(category: BacCategory, level: number, avoid: Set<string>): Question {
  const all = BAC_BANK.filter((b) => b.category === category);
  const fresh = all.filter((b) => !avoid.has("q:" + b.id));
  const usable = fresh.length ? fresh : all;
  const target = level >= 5 ? 5 : 4;
  const exact = usable.filter((b) => b.level === target);
  const b = pick(exact.length ? exact : usable);
  const { choices, answerIndex } = withChoices(b.answer, b.wrong);
  return {
    ref: "q:" + b.id,
    category,
    level: b.level,
    prompt: b.prompt,
    notion: b.notion,
    choices,
    answerIndex,
    explanation: b.explanation,
    source: { label: "Wikipédia", url: wikiUrl(b.source) },
  };
}

export function makeQuestion(category: Category, level: number, avoid: Set<string>): Question {
  const l = Math.min(5, Math.max(1, level));
  if (isBac(category)) return bacQuestion(category, l, avoid);
  switch (category) {
    case "capitals":
      return capitalQuestion(l, avoid);
    case "flags":
      return flagQuestion(l, avoid);
    case "math":
      return mathQuestion(l);
    case "sciences":
    case "culture":
      return bankQuestion(category, l, avoid);
    case "leaders":
      return leaderQuestion(l, avoid);
    case "animals":
      return animalQuestion(l, avoid);
    case "politics":
      // Questions rédigées (institutions, notions) et, une fois sur trois, « parlement de ce pays » (Wikidata)
      return (Math.random() < 0.33 && parliamentQuestion(l, avoid)) || bankQuestion("politics", l, avoid);
  }
}
