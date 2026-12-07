// Fabrique les données des catégories « Dirigeants » et « Animaux » du jeu en famille.
// - Dirigeants : à partir de la copie Wikidata (src/data/snapshots/leaders.json, voir npm run snapshot).
// - Animaux : liste choisie par noms scientifiques (sans ambiguïté), complétée par Wikidata et GBIF.
// Usage : node scripts/build-game-packs.mjs
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { root } from "./lib/env.mjs";

const UA = { "User-Agent": "Worldly/0.1 (educational app)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Une requête à la fois, avec pause, et nouvelles tentatives sur 429 (limite de Wikidata) en respectant Retry-After.
const getJson = async (url, attempt = 0) => {
  await sleep(700);
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) });
  if ((r.status === 429 || r.status >= 500) && attempt < 4) {
    await sleep((Number(r.headers.get("retry-after")) || 10) * 1000);
    return getJson(url, attempt + 1);
  }
  if (!r.ok) throw new Error(`${new URL(url).host} : ${r.status}`);
  return r.json();
};

// ─── Dirigeants ───
const snap = JSON.parse(await readFile(join(root, "src", "data", "snapshots", "leaders.json"), "utf8"));
const countries = JSON.parse(await readFile(join(root, "src", "data", "countries.json"), "utf8"));
const byIso = new Map(countries.map((c) => [c.iso, c]));
const leaders = [];
for (const s of snap.data.filter((x) => x.status === "ok")) {
  const c = byIso.get(s.country);
  if (!c) continue;
  const other = snap.data.find((x) => x.country === s.country && x.role !== s.role && x.status === "ok");
  const both = other?.leader?.qid === s.leader.qid;
  if (both && s.role === "head_of_government") continue; // une seule entrée si la même personne occupe les deux postes
  leaders.push({
    qid: s.leader.qid,
    name: s.leader.name,
    iso: s.country,
    role: both ? "both" : s.role,
    start: s.leader.start ?? null,
    image: s.leader.image ?? null,
    region: c.region,
    tier: c.tier,
  });
}
await writeFile(join(root, "src", "data", "game-leaders.json"), JSON.stringify({ fetchedAt: snap.fetchedAt, leaders }));
console.log(`✓ ${leaders.length} dirigeants (données Wikidata du ${snap.fetchedAt.slice(0, 10)})`);

// ─── Parlements (catégorie Politique), depuis src/data/countries/*.json ───
const parliaments = [];
for (const f of await readdir(join(root, "src", "data", "countries")).catch(() => [])) {
  const k = JSON.parse(await readFile(join(root, "src", "data", "countries", f), "utf8"));
  const l = k.politics?.legislatures?.[0];
  if (l?.name) parliaments.push({ iso: k.iso, name: l.name.charAt(0).toUpperCase() + l.name.slice(1), chambers: l.chambers.map((c) => c.name), wiki: l.wiki });
}
await writeFile(join(root, "src", "data", "game-politics.json"), JSON.stringify({ parliaments }));
console.log(`✓ ${parliaments.length} parlements`);
if (process.argv.includes("--politics-only")) process.exit(0);

// ─── Animaux ───
// Niveau = notoriété auprès d'un jeune public (1 très connu → 5 rare).
const ANIMALS = {
  1: ["Panthera leo", "Loxodonta africana", "Giraffa camelopardalis", "Ailuropoda melanoleuca", "Panthera tigris", "Ursus maritimus", "Balaenoptera musculus", "Hippopotamus amphibius", "Camelus dromedarius", "Canis lupus", "Vulpes vulpes", "Aptenodytes forsteri"],
  2: ["Ornithorhynchus anatinus", "Phascolarctos cinereus", "Gorilla gorilla", "Acinonyx jubatus", "Crocodylus niloticus", "Struthio camelus", "Octopus vulgaris", "Apis mellifera", "Chelonia mydas", "Pongo pygmaeus", "Rangifer tarandus", "Elephas maximus"],
  3: ["Ambystoma mexicanum", "Okapia johnstoni", "Varanus komodoensis", "Dendrobates tinctorius", "Ailurus fulgens", "Hydrochoerus hydrochaeris", "Lynx pardinus", "Vultur gryphus", "Carcharodon carcharias", "Danaus plexippus", "Mola mola", "Physeter macrocephalus"],
  4: ["Dugong dugon", "Saiga tatarica", "Rhinopithecus roxellana", "Pygoscelis adeliae", "Latimeria chalumnae", "Sphenodon punctatus", "Pteropus vampyrus", "Bradypus variegatus", "Dasypus novemcinctus", "Psittacus erithacus"],
  5: ["Cryptoprocta ferox", "Proteus anguinus", "Pristis pristis", "Antilocapra americana", "Ateles geoffroyi", "Okapia johnstoni"],
};
const CLASS_FR = {
  Mammalia: "Mammifères", Aves: "Oiseaux", Reptilia: "Reptiles", Squamata: "Reptiles", Testudines: "Reptiles", Crocodylia: "Reptiles",
  Amphibia: "Amphibiens", Actinopterygii: "Poissons", Chondrichthyes: "Poissons", Elasmobranchii: "Poissons", Sarcopterygii: "Poissons",
  Insecta: "Insectes", Cephalopoda: "Mollusques", Gastropoda: "Mollusques",
};

const animals = [];
const seen = new Set();
const failed = [];
for (const [level, names] of Object.entries(ANIMALS)) {
  for (const sci of names) {
    if (seen.has(sci)) continue;
    seen.add(sci);
    try {
      const s = await getJson(`https://www.wikidata.org/w/api.php?format=json&action=query&list=search&srlimit=10&srsearch=${encodeURIComponent(`"${sci}" haswbstatement:P31=Q16521`)}`);
      const ids = s.query.search.map((x) => x.title);
      const ents = ids.length ? (await getJson(`https://www.wikidata.org/w/api.php?format=json&action=wbgetentities&ids=${ids.join("|")}&props=labels|claims&languages=fr`)).entities : {};
      const e = Object.values(ents).find((x) => x.claims?.P225?.[0]?.mainsnak.datavalue?.value === sci);
      const gbif = e?.claims?.P846?.[0]?.mainsnak.datavalue?.value;
      const name = e?.labels?.fr?.value;
      if (!e || !gbif || !name || name === sci) throw new Error("pas d'élément Wikidata avec un nom français");
      const sp = await getJson(`https://api.gbif.org/v1/species/${gbif}`);
      if (sp.kingdom !== "Animalia") throw new Error("pas dans le règne animal selon GBIF");
      const group = CLASS_FR[sp.class] ?? CLASS_FR[sp.order];
      if (!group) throw new Error(`classe non prise en charge : ${sp.class}`);
      const file = e.claims.P18?.[0]?.mainsnak.datavalue?.value;
      animals.push({
        qid: e.id,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        scientific: sci,
        group,
        level: Number(level),
        image: file ? "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(file.replace(/ /g, "_")) : null,
      });
    } catch (err) {
      failed.push(`${sci} (${err.message})`);
    }
  }
}
await writeFile(join(root, "src", "data", "game-animals.json"), JSON.stringify({ fetchedAt: new Date().toISOString(), animals }));
console.log(`✓ ${animals.length} animaux, dont ${animals.filter((a) => a.image).length} avec photo`);
if (failed.length) console.log("Écartés :\n  " + failed.join("\n  "));
