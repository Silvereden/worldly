import pack from "@/data/game-animals.json";
import { pick, shuffle, withChoices } from "../random";
import type { Question } from "../types";

// Animaux choisis par nom scientifique, complétés par Wikidata et GBIF (npm run game:packs).
type A = { qid: string; name: string; scientific: string; group: string; level: number; image: string | null };
const ANIMALS = (pack as { animals: A[] }).animals.map((a) => ({ ...a, name: a.name.replace(/\s*\(.*\)$/, "") }));
const GROUPS = ["Mammifères", "Oiseaux", "Reptiles", "Amphibiens", "Poissons", "Insectes", "Mollusques"];

export function animalQuestion(level: number, avoid: Set<string>): Question {
  const fresh = ANIMALS.filter((a) => !avoid.has("animal:" + a.qid));
  const usable = fresh.length ? fresh : ANIMALS;
  const exact = usable.filter((a) => a.level === level);
  const a = pick(exact.length ? exact : usable.filter((x) => x.level <= level).length ? usable.filter((x) => x.level <= level) : usable);
  const source = { label: "Wikidata · GBIF", url: `https://www.wikidata.org/wiki/${a.qid}` };
  const explanation = `${a.name} (${a.scientific}) fait partie des ${a.group.toLowerCase()}.`;

  // Niveaux 1-2 : surtout « Quel est cet animal ? » (photo). Ensuite, de plus en plus « À quel groupe appartient-il ? ».
  if (a.image && Math.random() < (level <= 2 ? 0.8 : 0.5)) {
    const others = shuffle(ANIMALS.filter((x) => x.qid !== a.qid && (level < 3 || x.group === a.group)));
    const { choices, answerIndex } = withChoices(a.name, (others.length >= 3 ? others : shuffle(ANIMALS.filter((x) => x.qid !== a.qid))).map((x) => x.name));
    return { ref: "animal:" + a.qid, category: "animals", level, prompt: "Quel est cet animal ?", image: `${a.image}?width=480`, choices, answerIndex, explanation, source };
  }
  const { choices, answerIndex } = withChoices(a.group, shuffle(GROUPS.filter((g) => g !== a.group)));
  return { ref: "animal:" + a.qid, category: "animals", level, prompt: "À quel groupe appartient cet animal ?", subject: a.name, image: a.image ? `${a.image}?width=480` : undefined, choices, answerIndex, explanation, source };
}
