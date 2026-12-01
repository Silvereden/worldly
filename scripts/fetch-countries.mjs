// Télécharge les pays (membres de l'ONU + Vatican + Palestine), leurs capitales,
// continents et populations depuis Wikidata, et écrit src/data/countries.raw.json.
// Usage : node scripts/fetch-countries.mjs
// Le fichier brut est ensuite normalisé par scripts/build-countries.mjs.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const query = await readFile(join(root, "scripts", "countries.rq"), "utf8");

const url = "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query);
const res = await fetch(url, {
  headers: {
    Accept: "application/sparql-results+json",
    "User-Agent": "worldly-dev/0.1 (educational app prototype)",
  },
});
if (!res.ok) throw new Error(`Wikidata a répondu ${res.status}`);
const json = await res.json();

const byIso = new Map();
for (const b of json.results.bindings) {
  const iso = b.iso.value.toUpperCase();
  const e = byIso.get(iso) ?? {
    iso,
    qid: b.c.value.split("/").pop(),
    name: b.nameFr.value,
    capitals: new Set(),
    continents: new Set(),
    population: 0,
  };
  if (b.capFr) e.capitals.add(b.capFr.value);
  if (b.contFr) e.continents.add(b.contFr.value);
  if (b.pop) e.population = Math.max(e.population, Number(b.pop.value));
  byIso.set(iso, e);
}

const out = [...byIso.values()]
  .map((e) => ({ ...e, capitals: [...e.capitals], continents: [...e.continents] }))
  .sort((a, b) => a.name.localeCompare(b.name, "fr"));

await mkdir(join(root, "src", "data"), { recursive: true });
await writeFile(join(root, "src", "data", "countries.raw.json"), JSON.stringify(out, null, 1));
console.log(`${out.length} pays écrits dans src/data/countries.raw.json`);
