import pack from "@/data/game-leaders.json";
import { formatDateFr } from "../date";
import { pick, shuffle, withChoices } from "../random";
import type { Question } from "../types";
import { COUNTRIES } from "./countries";

// Dirigeants actuels, d'après la copie Wikidata (npm run snapshot puis npm run game:packs).
type L = { qid: string; name: string; iso: string; role: "head_of_state" | "head_of_government" | "both"; start: string | null; image: string | null; region: string; tier: number };
const LEADERS = (pack as { leaders: L[] }).leaders;
const DATA_DATE = formatDateFr((pack as { fetchedAt: string }).fetchedAt);
const countryName = (iso: string) => COUNTRIES.find((c) => c.iso === iso)?.name ?? iso;

const ROLE = { head_of_state: "chef de l'État", head_of_government: "chef du gouvernement", both: "chef de l'État et du gouvernement" } as const;
const ASK = {
  head_of_state: "Qui est le chef de l'État de ce pays ?",
  head_of_government: "Qui est le chef du gouvernement de ce pays ?",
  both: "Qui dirige ce pays (chef de l'État et du gouvernement) ?",
} as const;

function pool(level: number, avoid: Set<string>) {
  const fresh = LEADERS.filter((l) => !avoid.has("leader:" + l.qid + l.role));
  const usable = fresh.length ? fresh : LEADERS;
  const exact = usable.filter((l) => (level === 5 ? l.tier >= 4 : l.tier === level));
  return exact.length ? exact : usable.filter((l) => l.tier <= level);
}

export function leaderQuestion(level: number, avoid: Set<string>): Question {
  const l = pick(pool(level, avoid));
  // Leurres de la même région à partir du niveau 3 (plus difficile), sinon de partout
  const others = shuffle(LEADERS.filter((x) => x.qid !== l.qid && x.iso !== l.iso && (level < 3 || x.region === l.region)));
  const since = l.start ? ` depuis le ${formatDateFr(l.start)}` : "";
  const explanation = `${l.name} est ${ROLE[l.role]} (pays : ${countryName(l.iso)})${since}, d'après Wikidata (données du ${DATA_DATE}).`;
  const source = { label: "Wikidata", url: `https://www.wikidata.org/wiki/${l.qid}` };

  // Niveaux 4-5, une fois sur trois : depuis quelle année est-il en fonction ? (leurres : années proches)
  const year = l.start ? Number(l.start.slice(0, 4)) : null;
  if (level >= 4 && year && Math.random() < 0.33) {
    const near = shuffle([-4, -3, -2, -1, 1, 2, 3].map((d) => year + d).filter((y) => y <= new Date().getFullYear()));
    const { choices, answerIndex } = withChoices(String(year), near.map(String));
    return { ref: "leader:" + l.qid + l.role, category: "leaders", level, prompt: `Depuis quelle année ${l.name} est-il ou elle ${ROLE[l.role]} ?`, subject: countryName(l.iso), flagIso: l.iso.toLowerCase(), choices, answerIndex, explanation, source };
  }

  // Avec photo, une fois sur deux : « De quel pays est ce dirigeant ? »
  if (l.image && Math.random() < 0.5) {
    const { choices, answerIndex } = withChoices(countryName(l.iso), [...new Set(others.map((x) => countryName(x.iso)))]);
    return { ref: "leader:" + l.qid + l.role, category: "leaders", level, prompt: "Ce dirigeant est à la tête de quel pays ?", subject: l.name, image: `${l.image}?width=320`, choices, answerIndex, explanation, source };
  }
  const { choices, answerIndex } = withChoices(l.name, [...new Set(others.map((x) => x.name))]);
  return { ref: "leader:" + l.qid + l.role, category: "leaders", level, prompt: ASK[l.role], subject: countryName(l.iso), flagIso: l.iso.toLowerCase(), choices, answerIndex, explanation, source };
}
