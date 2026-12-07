import { pick, randInt, withChoices } from "../random";
import type { Question } from "../types";

type Problem = { text: string; answer: number; explain: string; unit?: string };

const fmt = (n: number) => n.toLocaleString("fr-FR");

// Chaque générateur calcule la réponse : elle est toujours exacte.
const GENERATORS: Record<number, (() => Problem)[]> = {
  1: [
    () => {
      const a = randInt(1, 10), b = randInt(1, 10);
      return { text: `${a} + ${b}`, answer: a + b, explain: `${a} + ${b} = ${a + b}` };
    },
    () => {
      const a = randInt(5, 20), b = randInt(1, a);
      return { text: `${a} − ${b}`, answer: a - b, explain: `${a} − ${b} = ${a - b}` };
    },
    () => {
      const a = randInt(1, 10);
      return { text: `Le double de ${a}`, answer: 2 * a, explain: `Le double de ${a}, c'est ${a} + ${a} = ${2 * a}` };
    },
  ],
  2: [
    () => {
      const a = randInt(2, 10), b = randInt(2, 10);
      return { text: `${a} × ${b}`, answer: a * b, explain: `${a} × ${b} = ${a * b}` };
    },
    () => {
      const a = randInt(11, 60), b = randInt(11, 39);
      return { text: `${a} + ${b}`, answer: a + b, explain: `${a} + ${b} = ${a + b}` };
    },
    () => {
      const b = randInt(2, 10), q = randInt(2, 10);
      return { text: `${b * q} ÷ ${b}`, answer: q, explain: `${b * q} ÷ ${b} = ${q}, car ${b} × ${q} = ${b * q}` };
    },
    () => {
      const a = randInt(2, 20) * 2;
      return { text: `La moitié de ${a}`, answer: a / 2, explain: `La moitié de ${a}, c'est ${a} ÷ 2 = ${a / 2}` };
    },
  ],
  3: [
    () => {
      const [num, den] = pick([[1, 2], [1, 4], [3, 4], [1, 3], [2, 3], [1, 5]] as const);
      const base = den * randInt(2, 12);
      const ans = (base / den) * num;
      return { text: `${num}/${den} de ${base}`, answer: ans, explain: `${base} ÷ ${den} = ${base / den}, puis × ${num} = ${ans}` };
    },
    () => {
      const p = pick([10, 20, 25, 50]), base = pick([40, 60, 80, 120, 200, 300]);
      const ans = (base * p) / 100;
      return { text: `${p} % de ${base}`, answer: ans, explain: `${p} % de ${base} = ${base} × ${p} ÷ 100 = ${ans}` };
    },
    () => {
      const a = randInt(2, 9), x = randInt(1, 12), b = randInt(1, 20);
      return { text: `${a}x + ${b} = ${a * x + b}. Combien vaut x ?`, answer: x, explain: `${a}x = ${a * x + b} − ${b} = ${a * x}, donc x = ${a * x} ÷ ${a} = ${x}` };
    },
    () => {
      const a = randInt(2, 9), b = randInt(2, 9), c = randInt(2, 9);
      return { text: `${a} + ${b} × ${c}`, answer: a + b * c, explain: `On fait la multiplication d'abord : ${b} × ${c} = ${b * c}, puis ${a} + ${b * c} = ${a + b * c}` };
    },
  ],
  4: [
    () => {
      const n = randInt(11, 20);
      return { text: `${n}²`, answer: n * n, explain: `${n}² = ${n} × ${n} = ${n * n}` };
    },
    () => {
      const e = randInt(5, 10);
      return { text: `2 puissance ${e}`, answer: 2 ** e, explain: `2 multiplié ${e} fois par lui-même = ${2 ** e}` };
    },
    () => {
      const unit = randInt(2, 9), q1 = randInt(2, 6), q2 = randInt(7, 15);
      return {
        text: `${q1} cahiers coûtent ${unit * q1} €. Combien coûtent ${q2} cahiers ?`,
        answer: unit * q2,
        unit: " €",
        explain: `Un cahier coûte ${unit * q1} ÷ ${q1} = ${unit} €, donc ${q2} cahiers coûtent ${q2} × ${unit} = ${unit * q2} €`,
      };
    },
    () => {
      const a = randInt(-15, -2), b = randInt(3, 20);
      return { text: `(${a}) + ${b}`, answer: a + b, explain: `(${a}) + ${b} = ${a + b}` };
    },
  ],
  5: [
    () => {
      const p = pick([15, 12, 35, 45, 75]), base = pick([240, 360, 480, 620, 840]);
      const ans = (base * p) / 100;
      return { text: `${p} % de ${base}`, answer: ans, explain: `${p} % de ${base} = ${base} × ${p} ÷ 100 = ${fmt(ans)}` };
    },
    () => {
      const n = randInt(12, 99);
      return { text: `${n} × 11`, answer: n * 11, explain: `${n} × 11 = ${n} × 10 + ${n} = ${n * 10} + ${n} = ${n * 11}` };
    },
    () => {
      const n = pick([25, 35, 45, 55, 65, 75, 85, 95]);
      return { text: `${n}²`, answer: n * n, explain: `${n}² = ${n} × ${n} = ${fmt(n * n)}` };
    },
    () => {
      const price = pick([80, 120, 150, 200, 250]), up = pick([10, 20, 25]), down = pick([10, 20]);
      const after = (price * (100 + up) * (100 - down)) / 10000;
      return {
        text: `Un prix de ${price} € augmente de ${up} %, puis baisse de ${down} %. Nouveau prix ?`,
        answer: after,
        unit: " €",
        explain: `${price} × ${fmt(1 + up / 100)} = ${fmt((price * (100 + up)) / 100)} €, puis × ${fmt(1 - down / 100)} = ${fmt(after)} €`,
      };
    },
  ],
};

function distractorsFor(answer: number) {
  const step = Math.max(1, Math.round(Math.abs(answer) * 0.1));
  const out = new Set<number>();
  for (const d of [step, -step, 2 * step, -2 * step, 1, -1, 10, -10]) {
    const v = answer + d;
    if (v !== answer && (answer < 0 || v >= 0)) out.add(Number.isInteger(answer) ? v : Math.round(v * 100) / 100);
    if (out.size >= 6) break;
  }
  return [...out].sort(() => Math.random() - 0.5);
}

export function mathQuestion(level: number): Question {
  const p = pick(GENERATORS[Math.min(5, Math.max(1, level))])();
  const show = (n: number) => fmt(n) + (p.unit ?? "");
  const { choices, answerIndex } = withChoices(show(p.answer), distractorsFor(p.answer).map(show));
  return {
    ref: `math:${level}:${p.text}`,
    category: "math",
    level,
    prompt: "Calcule :",
    subject: p.text,
    choices,
    answerIndex,
    explanation: p.explain + ".",
  };
}
