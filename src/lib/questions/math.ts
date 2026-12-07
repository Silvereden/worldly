import { pick, randInt, shuffle, withChoices } from "../random";
import type { Question } from "../types";

// Une réponse est soit un nombre (les leurres sont alors des erreurs de calcul plausibles),
// soit un texte (racines, fractions…) accompagné de ses propres leurres.
type Problem = ({ text: string; answer: number; explain: string; unit?: string; traps?: number[] } | { text: string; answerText: string; wrong: string[]; explain: string }) & { prompt?: string };

const fmt = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 4 });
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (n: number, d: number) => {
  const g = gcd(n, d);
  const [a, b] = [n / g, d / g];
  return b === 1 ? String(a) : `${a}/${b}`;
};
const comb = (n: number, k: number) => {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
};
const signed = (n: number) => (n < 0 ? `− ${-n}` : `+ ${n}`);
/** Polynôme lisible : on omet les termes nuls et les coefficients 1 (« x² − x » et non « x² − 1x + 0 »). */
function poly(terms: [number, string][]) {
  const parts = terms
    .filter(([c]) => c !== 0)
    .map(([c, v], i) => {
      const abs = Math.abs(c) === 1 && v ? v : `${Math.abs(c)}${v}`;
      return i === 0 ? (c < 0 ? "−" : "") + abs : `${c < 0 ? "−" : "+"} ${abs}`;
    });
  return parts.join(" ") || "0";
}
/** Trois leurres distincts, différents de la réponse. */
const three = (answer: string, candidates: string[]) => [...new Set(candidates.filter((c) => c !== answer))].slice(0, 3);

// Chaque générateur calcule la réponse : elle est toujours exacte.
const GENERATORS: Record<number, (() => Problem)[]> = {
  // 6-8 ans
  1: [
    () => {
      const a = randInt(3, 15), b = randInt(2, 15);
      return { text: `${a} + ${b}`, answer: a + b, explain: `${a} + ${b} = ${a + b}` };
    },
    () => {
      const a = randInt(10, 30), b = randInt(2, a - 1);
      return { text: `${a} − ${b}`, answer: a - b, explain: `${a} − ${b} = ${a - b}` };
    },
    () => {
      const a = randInt(3, 15);
      return { text: `Le double de ${a}`, answer: 2 * a, explain: `Le double de ${a}, c'est ${a} + ${a} = ${2 * a}` };
    },
    () => {
      const a = randInt(2, 17), t = pick([10, 20]);
      return { text: `${a} + ? = ${t}`, answer: t - a, explain: `Il manque ${t - a}, car ${a} + ${t - a} = ${t}` };
    },
  ],
  // 9-11 ans
  2: [
    () => {
      const a = randInt(6, 12), b = randInt(6, 12);
      return { text: `${a} × ${b}`, answer: a * b, explain: `${a} × ${b} = ${a * b}`, traps: [a * (b - 1), a * b + a, (a - 1) * b] };
    },
    () => {
      const a = randInt(35, 89), b = randInt(17, 59);
      return { text: `${a} + ${b}`, answer: a + b, explain: `${a} + ${b} = ${a + b}`, traps: [a + b - 10, a + b + 10] };
    },
    () => {
      const a = randInt(52, 99), b = randInt(17, 48);
      return { text: `${a} − ${b}`, answer: a - b, explain: `${a} − ${b} = ${a - b}`, traps: [a - b + 10, a - b - 10] };
    },
    () => {
      const b = randInt(6, 12), q = randInt(6, 12);
      return { text: `${b * q} ÷ ${b}`, answer: q, explain: `${b * q} ÷ ${b} = ${q}, car ${b} × ${q} = ${b * q}` };
    },
    () => {
      const a = randInt(12, 99) / 10, m = pick([10, 100]);
      return { text: `${fmt(a)} × ${m}`, answer: Math.round(a * m * 100) / 100, explain: `Multiplier par ${m}, c'est décaler la virgule de ${m === 10 ? "1 rang" : "2 rangs"} : ${fmt(a * m)}`, traps: [a * (m / 10), a * m * 10] };
    },
  ],
  // 12-14 ans
  3: [
    () => {
      const [num, den] = pick([[2, 3], [3, 4], [3, 5], [5, 6], [4, 7], [3, 8]] as const);
      const base = den * randInt(3, 15);
      const ans = (base / den) * num;
      return { text: `${num}/${den} de ${base}`, answer: ans, explain: `${base} ÷ ${den} = ${base / den}, puis × ${num} = ${ans}`, traps: [base / den, base / num] };
    },
    () => {
      const a = randInt(2, 9), x = randInt(-9, 12), b = randInt(-20, 20);
      return {
        text: `${a}x ${signed(b)} = ${a * x + b}. Combien vaut x ?`,
        answer: x,
        explain: `${a}x = ${a * x + b} ${signed(-b)} = ${a * x}, donc x = ${a * x} ÷ ${a} = ${x}`,
        traps: [-x, x + 1, Math.round(((a * x + b + b) / a) * 100) / 100],
      };
    },
    () => {
      const a = randInt(2, 9), b = randInt(2, 9), c = randInt(2, 9), d = randInt(2, 6);
      const ans = (a + b) * c - d * d;
      return { text: `(${a} + ${b}) × ${c} − ${d}²`, answer: ans, explain: `(${a + b}) × ${c} = ${(a + b) * c}, puis ${d}² = ${d * d}, donc ${(a + b) * c} − ${d * d} = ${ans}`, traps: [a + b * c - d * d, (a + b) * c - 2 * d] };
    },
    () => {
      const [x, y, z] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25]] as const);
      return { text: `Triangle rectangle de côtés ${x} et ${y} : longueur de l'hypoténuse ?`, answer: z, explain: `Pythagore : ${x}² + ${y}² = ${x * x} + ${y * y} = ${z * z}, et √${z * z} = ${z}`, traps: [x + y, z + 1, z - 2] };
    },
    () => {
      const a = randInt(-9, -2), b = randInt(-9, 9) || 3;
      return { text: `(${a}) × (${b})`, answer: a * b, explain: `Le produit de deux nombres de même signe est positif, de signes contraires négatif : ${a * b}`, traps: [-a * b, a + b] };
    },
    () => {
      const e1 = randInt(2, 6), e2 = randInt(2, 6);
      return { text: `10^${e1} × 10^${e2} = 10^?`, answer: e1 + e2, explain: `On additionne les exposants : ${e1} + ${e2} = ${e1 + e2}`, traps: [e1 * e2, Math.abs(e1 - e2) || 1] };
    },
  ],
  // 15-17 ans (programme de seconde et de première)
  4: [
    () => {
      let r1 = randInt(-6, 6), r2 = randInt(-6, 6);
      if (r1 === r2) r2 = r1 + 3;
      [r1, r2] = [Math.min(r1, r2), Math.max(r1, r2)];
      const s = -(r1 + r2), p = r1 * r2;
      const eq = `${poly([[1, "x²"], [s, "x"], [p, ""]])} = 0`;
      const pair = (a: number, b: number) => (a === b ? `x = ${a} seulement` : `x = ${Math.min(a, b)} ou x = ${Math.max(a, b)}`);
      return {
        prompt: "Résous l'équation :",
        text: eq,
        answerText: pair(r1, r2),
        wrong: three(pair(r1, r2), [pair(-r1, -r2), pair(r1, -r2), pair(-r1, r2), pair(r1 + 1, r2 + 1), pair(r1 - 1, r2 - 1), pair(r1 + 2, r2), pair(r1 - 2, r2 + 2), pair(r1, r2 + 3)]),
        explain: `Δ = ${s * s} − 4 × ${p} = ${s * s - 4 * p}, et les racines sont ${r1} et ${r2} (leur somme vaut ${r1 + r2}, leur produit ${p})`,
      };
    },
    () => {
      const x = randInt(-5, 8), y = randInt(-5, 8);
      const a = randInt(1, 4), b = randInt(1, 4);
      return {
        text: `x + y = ${x + y} et ${a}x − ${b}y = ${a * x - b * y}. Combien vaut x ?`,
        answer: x,
        explain: `De la première équation, y = ${x + y} − x. On remplace : ${a}x − ${b}(${x + y} − x) = ${a * x - b * y}, soit ${a + b}x = ${(a + b) * x}, donc x = ${x} (et y = ${y})`,
        traps: [y, x + 1, -x],
      };
    },
    () => {
      const a = randInt(2, 5), b = randInt(-6, 6), c = randInt(-9, 9), x = randInt(-3, 3);
      const d = 2 * a * x + b;
      return { text: `f(x) = ${poly([[a, "x²"], [b, "x"], [c, ""]])}. Combien vaut f′(${x}) ?`, answer: d, explain: `f′(x) = ${2 * a}x ${signed(b)}, donc f′(${x}) = ${2 * a} × ${x} ${signed(b)} = ${d}`, traps: [a * x * x + b * x + c, a * x + b, d + 2 * a] };
    },
    () => {
      const remise = pick([10, 20, 25, 30, 40]), avant = pick([40, 60, 80, 120, 150, 200, 250]);
      const apres = (avant * (100 - remise)) / 100;
      return {
        text: `Après une remise de ${remise} %, un article coûte ${fmt(apres)} €. Prix avant la remise ?`,
        answer: avant,
        unit: " €",
        explain: `Prix initial × ${fmt(1 - remise / 100)} = ${fmt(apres)}, donc prix initial = ${fmt(apres)} ÷ ${fmt(1 - remise / 100)} = ${avant} €. (Ajouter ${remise} % au prix réduit ne suffit pas)`,
        traps: [Math.round(apres * (1 + remise / 100) * 100) / 100, apres + remise],
      };
    },
    () => {
      const u0 = randInt(-5, 10), r = randInt(-4, 7) || 2, n = randInt(8, 30);
      return { text: `Suite arithmétique : u₀ = ${u0} et raison ${r}. Combien vaut le terme u(${n}) ?`, answer: u0 + n * r, explain: `uₙ = u₀ + n × r = ${u0} + ${n} × ${r} = ${u0 + n * r}`, traps: [u0 + (n - 1) * r, u0 * n * r, u0 + (n + 1) * r] };
    },
    () => {
      const k = pick([2, 3, 4, 5, 6]);
      return { text: `On lance deux dés équilibrés. Probabilité que la somme fasse ${k + 1} ?`, answerText: frac(k, 36), wrong: three(frac(k, 36), [frac(k + 1, 36), frac(1, 11), frac(1, 6), frac(k - 1, 36), frac(k, 18)]), explain: `Il y a 36 issues équiprobables, dont ${k} donnent une somme de ${k + 1} : probabilité ${k}/36 = ${frac(k, 36)}` };
    },
  ],
  // Adultes et révisions de terminale
  5: [
    () => {
      const n = randInt(5, 12), k = randInt(2, 4);
      return { text: `Nombre de façons de choisir ${k} personnes parmi ${n} (sans ordre)`, answer: comb(n, k), explain: `C(${n}, ${k}) = ${n}! ÷ (${k}! × ${n - k}!) = ${comb(n, k)}`, traps: [comb(n, k) * (k === 2 ? 2 : 6), n * k, comb(n, k - 1)] };
    },
    () => {
      const u0 = randInt(1, 5), q = pick([2, 3]), n = randInt(4, 7);
      const sum = (u0 * (q ** (n + 1) - 1)) / (q - 1);
      return { text: `Suite géométrique : u₀ = ${u0} et raison ${q}. Somme u₀ + u₁ + … + u(${n}) ?`, answer: sum, explain: `Somme = u₀ × (q^(n+1) − 1) ÷ (q − 1) = ${u0} × (${q}^${n + 1} − 1) ÷ ${q - 1} = ${sum}`, traps: [u0 * q ** n, (u0 * (q ** n - 1)) / (q - 1), sum + u0 * q ** (n + 1)] };
    },
    () => {
      const a = randInt(1, 4), b = randInt(1, 3);
      // ∫₀^b (a·3x²) dx = a·b³ : réponse entière
      return { text: `∫ de 0 à ${b} de ${3 * a}x² dx`, answer: a * b ** 3, explain: `Une primitive de ${3 * a}x² est ${a}x³, donc l'intégrale vaut ${a} × ${b}³ − 0 = ${a * b ** 3}`, traps: [3 * a * b ** 3, 3 * a * b ** 2, a * b ** 2] };
    },
    () => {
      const e = randInt(5, 12);
      return { text: `log₂(${2 ** e})`, answer: e, explain: `2^${e} = ${2 ** e}, donc log₂(${2 ** e}) = ${e}`, traps: [e - 1, e + 1, 2 ** e / 2] };
    },
    () => {
      const n = pick([10, 20, 50, 100]), p = pick([0.1, 0.2, 0.3, 0.4, 0.5]);
      return { text: `X suit une loi binomiale B(${n} ; ${fmt(p)}). Espérance E(X) ?`, answer: Math.round(n * p * 100) / 100, explain: `E(X) = n × p = ${n} × ${fmt(p)} = ${fmt(n * p)}`, traps: [Math.round(n * p * (1 - p) * 100) / 100, n * (1 - p), p] };
    },
    () => {
      const base = pick([1000, 2000, 5000]), t = pick([2, 3, 4, 5]), years = pick([2, 3]);
      const v = Math.round(base * (1 + t / 100) ** years * 100) / 100;
      return {
        text: `${base} € placés à ${t} % par an, intérêts composés. Capital après ${years} ans ?`,
        answer: v,
        unit: " €",
        explain: `${base} × ${fmt(1 + t / 100)}^${years} = ${fmt(v)} € (les intérêts produisent eux-mêmes des intérêts)`,
        traps: [base * (1 + (t * years) / 100), Math.round(base * (1 + t / 100) ** (years + 1) * 100) / 100],
      };
    },
    () => {
      const a = randInt(23, 97), m = pick([7, 9, 11, 13]);
      return { text: `Reste de la division euclidienne de ${a * 3 + 1} par ${m}`, answer: (a * 3 + 1) % m, explain: `${a * 3 + 1} = ${m} × ${Math.floor((a * 3 + 1) / m)} + ${(a * 3 + 1) % m}`, traps: [Math.floor((a * 3 + 1) / m), ((a * 3 + 1) % m) + 1, m - ((a * 3 + 1) % m)] };
    },
  ],
};

function distractorsFor(answer: number, traps: number[] = []) {
  const step = Math.max(1, Math.round(Math.abs(answer) * 0.1));
  const out = new Set<number>();
  const clean = (v: number) => (Number.isInteger(answer) ? Math.round(v) : Math.round(v * 100) / 100);
  // D'abord les erreurs typiques prévues par le générateur, puis des valeurs proches.
  for (const v of [...shuffle(traps), answer + step, answer - step, answer + 2 * step, answer - 2 * step, answer + 1, answer - 1, answer + 10]) {
    const c = clean(v);
    if (Number.isFinite(c) && c !== answer && (answer < 0 || c >= 0)) out.add(c);
    if (out.size >= 3) break;
  }
  return [...out];
}

export function mathQuestion(level: number): Question {
  const p = pick(GENERATORS[Math.min(5, Math.max(1, level))])();
  let choices: string[], answerIndex: number, answerLabel: string;
  if ("answerText" in p) {
    ({ choices, answerIndex } = withChoices(p.answerText, p.wrong));
    answerLabel = p.answerText;
  } else {
    const show = (n: number) => fmt(n) + (p.unit ?? "");
    ({ choices, answerIndex } = withChoices(show(p.answer), distractorsFor(p.answer, p.traps).map(show)));
    answerLabel = show(p.answer);
  }
  return {
    ref: `math:${level}:${p.text}`,
    category: "math",
    level,
    prompt: p.prompt ?? (p.text.includes("?") || p.text.length > 28 ? "Question :" : "Calcule :"),
    subject: p.text,
    choices,
    answerIndex,
    explanation: `${p.explain}. Réponse : ${answerLabel}.`,
  };
}
