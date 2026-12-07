// Contrôle des banques de questions rédigées : structure (identifiants uniques, 3 leurres distincts,
// réponse absente des leurres) et existence de chaque article Wikipédia cité comme source.
// Usage : npm run questions:check
import { BAC_BANK } from "../src/data/bac-bank.ts";
import { BANK } from "../src/data/bank.ts";
import { POLITICS_BANK } from "../src/data/politics-bank.ts";

type Item = { id: string; prompt: string; answer: string; wrong: string[]; source: string };
const all: Item[] = [...BANK, ...POLITICS_BANK, ...BAC_BANK];
const problems: string[] = [];

const seen = new Set<string>();
for (const q of all) {
  if (seen.has(q.id)) problems.push(`${q.id} : identifiant en double`);
  seen.add(q.id);
  if (new Set(q.wrong).size !== 3) problems.push(`${q.id} : leurres en double`);
  if (q.wrong.includes(q.answer)) problems.push(`${q.id} : la bonne réponse figure dans les leurres`);
}

// Les titres sont vérifiés par paquets de 50 ; les redirections sont acceptées (le lien fonctionne).
const titles = [...new Set(all.map((q) => q.source))];
const missing = new Set<string>();
for (let i = 0; i < titles.length; i += 50) {
  const batch = titles.slice(i, i + 50);
  const url = "https://fr.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&titles=" + encodeURIComponent(batch.join("|"));
  const res = await fetch(url, { headers: { "User-Agent": "Worldly/0.1 (question bank check)" } });
  if (!res.ok) throw new Error(`Wikipédia a répondu ${res.status}`);
  const d = (await res.json()) as { query: { pages: { title: string; missing?: boolean }[]; normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[] } };
  const resolve = (t: string) => {
    let x = d.query.normalized?.find((n) => n.from === t)?.to ?? t;
    x = d.query.redirects?.find((r) => r.from === x)?.to ?? x;
    return x;
  };
  for (const t of batch) {
    const page = d.query.pages.find((p) => p.title === resolve(t));
    if (!page || page.missing) missing.add(t);
  }
}
for (const t of missing) problems.push(`source introuvable sur Wikipédia : « ${t} » (${all.filter((q) => q.source === t).map((q) => q.id).join(", ")})`);

console.log(`${all.length} questions contrôlées, ${titles.length} articles sources.`);
if (problems.length) {
  console.log(problems.map((p) => "✗ " + p).join("\n"));
  process.exit(1);
}
console.log("✓ Tout est en ordre.");
