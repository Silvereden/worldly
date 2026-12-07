// Noms des 194 pays et de leurs capitales dans les 6 langues de l'ONU, depuis Wikidata.
// Écrit src/data/country-names.json : { "MA": { "name": { "en": "Morocco", … }, "capital": { … } } }
// Usage : node scripts/fetch-country-names.mjs
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { root } from "./lib/env.mjs";

const LANGS = ["en", "es", "ar", "zh", "ru"];
const countries = JSON.parse(await readFile(join(root, "src", "data", "countries.json"), "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function entities(ids) {
  for (let a = 0; ; a++) {
    await sleep(500);
    const r = await fetch(`https://www.wikidata.org/w/api.php?format=json&action=wbgetentities&props=labels|claims&languages=${LANGS.join("|")}|mul&ids=${ids.join("|")}`, { headers: { "User-Agent": "Worldly/0.1 (educational app)" } });
    const text = await r.text();
    if (r.ok && !text.startsWith("You are making")) return JSON.parse(text).entities;
    if (a > 6) throw new Error(`Wikidata : ${r.status}`);
    await sleep(10000 * (a + 1));
  }
}
const pick = (e, l) => (l === "zh" ? e?.labels?.["zh"]?.value : e?.labels?.[l]?.value) ?? e?.labels?.mul?.value ?? null;

const out = {};
for (let i = 0; i < countries.length; i += 50) {
  const batch = countries.slice(i, i + 50);
  const ents = await entities(batch.map((c) => c.qid));
  for (const c of batch) out[c.iso] = { name: Object.fromEntries(LANGS.map((l) => [l, pick(ents[c.qid], l) ?? c.name])) };
  console.log(`✓ ${Math.min(i + 50, countries.length)} pays`);
}
// Capitales : on retrouve l'élément Wikidata de la capitale principale (P36, rang préféré ou actuel)
const capIds = new Map();
for (let i = 0; i < countries.length; i += 50) {
  const batch = countries.slice(i, i + 50);
  const ents = await entities(batch.map((c) => c.qid));
  for (const c of batch) {
    const claims = (ents[c.qid]?.claims?.P36 ?? []).filter((x) => x.rank !== "deprecated" && !x.qualifiers?.P582);
    const pref = claims.filter((x) => x.rank === "preferred");
    const id = (pref.length ? pref : claims)[0]?.mainsnak.datavalue?.value?.id;
    if (id) capIds.set(c.iso, id);
  }
}
const ids = [...new Set(capIds.values())];
for (let i = 0; i < ids.length; i += 50) {
  const ents = await entities(ids.slice(i, i + 50));
  for (const [iso, id] of capIds) if (ents[id]) out[iso].capital = Object.fromEntries(LANGS.map((l) => [l, pick(ents[id], l)]).filter(([, v]) => v));
}
await writeFile(join(root, "src", "data", "country-names.json"), JSON.stringify(out));
console.log(`✓ Noms enregistrés : ${Object.keys(out).length} pays, ${[...capIds.keys()].length} capitales. Exemple Maroc :`, JSON.stringify(out.MA));
