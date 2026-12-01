// Normalise src/data/countries.raw.json (Wikidata) en src/data/countries.json
// pour le jeu, et copie les drapeaux (paquet flag-icons, licence MIT) dans public/flags.
// Usage : node scripts/build-countries.mjs
import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const raw = JSON.parse(await readFile(join(root, "src", "data", "countries.raw.json"), "utf8"));

// Corrections manuelles, chacune justifiée.
const NAME = {
  CN: "Chine", // « République populaire de Chine » trop long pour un jeu
  NL: "Pays-Bas", // « Royaume des Pays-Bas » inclut les territoires des Caraïbes
};
const CAPITAL = {
  YE: ["Sanaa", "Aden"], // Wikidata place Aden en premier ; Sanaa est la capitale constitutionnelle
  NO: ["Oslo"], // Wikidata renvoie une entité sans libellé français
  ZA: ["Pretoria", "Le Cap", "Bloemfontein"], // 3 capitales ; Pretoria = capitale administrative
  SZ: ["Mbabane", "Lobamba"], // Mbabane = administrative, Lobamba = royale et législative
  BO: ["Sucre", "La Paz"], // Sucre = constitutionnelle, La Paz = siège du gouvernement
  LK: ["Sri Jayawardenapura Kotte", "Colombo"],
};
const CONTINENT = { RU: "Europe", TR: "Asie", KZ: "Asie" };
// Exclus des questions de capitales : capitale disputée ou statut contesté (règle de neutralité).
const NO_CAPITAL_QUESTION = new Set(["IL", "PS", "YE"]);
// Taïwan n'est pas membre de l'ONU (Wikidata garde l'adhésion historique de la République de Chine).
const EXCLUDE = new Set(["TW"]);

const NOTE = {
  ZA: "L'Afrique du Sud a trois capitales : Pretoria (gouvernement), Le Cap (Parlement) et Bloemfontein (justice).",
  BO: "La Bolivie a deux capitales : Sucre (constitutionnelle) et La Paz (siège du gouvernement).",
  SZ: "L'Eswatini a deux capitales : Mbabane (administrative) et Lobamba (royale et législative).",
  CI: "Yamoussoukro est la capitale officielle, mais Abidjan reste la plus grande ville du pays.",
  NG: "Abuja a remplacé Lagos comme capitale en 1991.",
  BR: "Brasilia a été construite pour devenir la capitale et inaugurée en 1960.",
  AU: "Canberra a été choisie comme compromis entre Sydney et Melbourne.",
  CA: "Ottawa est la capitale, même si Toronto et Montréal sont plus grandes.",
  US: "Washington est la capitale, même si New York est la plus grande ville.",
  TR: "Ankara est la capitale depuis 1923, même si Istanbul est la plus grande ville.",
  CH: "La Suisse n'a pas officiellement de capitale : Berne est la « ville fédérale ».",
  // Capitales au statut contesté : présentées avec leur contexte, jamais comme un fait simple (neutralité).
  IL: "Israël a proclamé Jérusalem capitale. Ce statut n'est pas reconnu par la plupart des États, dont beaucoup ont leur ambassade à Tel-Aviv.",
  PS: "L'État de Palestine revendique Jérusalem-Est comme capitale ; ses institutions siègent à Ramallah. Le statut de Jérusalem est contesté.",
  YE: "Sanaa est la capitale selon la Constitution, mais elle est contrôlée par les Houthis depuis 2014 ; le gouvernement reconnu internationalement siège à Aden.",
};

// Difficulté des pays (1 = très connu des enfants français, 5 = très difficile).
const TIER1 = ["FR", "DE", "IT", "ES", "GB", "BE", "CH", "PT", "US", "JP", "EG", "GR"];
const TIER2 = ["NL", "AT", "PL", "SE", "NO", "DK", "FI", "IE", "CN", "RU", "IN", "MX", "AR", "MA",
  "DZ", "TN", "SN", "CA", "BR", "KR", "TH", "CU", "TR", "AU", "LU", "MC"];

function tierOf(c, continent) {
  if (TIER1.includes(c.iso)) return 1;
  if (TIER2.includes(c.iso)) return 2;
  const western = ["Europe", "Amérique du Nord", "Amérique du Sud"].includes(continent);
  if (western && c.population >= 1_000_000) return 3;
  if (western || c.population >= 15_000_000) return 4;
  return 5;
}

// Rattachement aux 13 régions de Worldly (CONCEPTION §4). Inspiré des sous-régions M49 de l'ONU, avec
// trois choix éditoriaux documentés : Mexique → Amérique du Nord ; Iran → Moyen-Orient ;
// Caucase (Arménie, Azerbaïdjan, Géorgie) → Europe orientale (membres du Conseil de l'Europe).
const REGIONS = {
  north_africa: "DZ EG LY MA SD TN",
  sub_saharan_africa: "AO BJ BW BF BI CV CM CF TD KM CD CG CI DJ GQ ER SZ ET GA GM GH GN GW KE LS LR MG MW ML MR MU MZ NA NE NG RW ST SN SC SL SO ZA SS TZ TG UG ZM ZW",
  western_europe: "AD AT BE CY DK FI FR DE GR IS IE IT LI LU MT MC NL NO PT SM ES SE CH GB VA",
  eastern_europe: "AL AM AZ BY BA BG HR CZ EE GE HU LV LT MD ME MK PL RO RU RS SK SI UA",
  north_america: "CA US MX",
  central_america: "BZ CR SV GT HN NI PA AG BS BB CU DM DO GD HT JM KN LC VC TT",
  south_america: "AR BO BR CL CO EC GY PY PE SR UY VE",
  middle_east: "BH IR IQ IL JO KW LB OM PS QA SA SY TR AE YE",
  east_asia: "CN JP KP KR MN",
  south_asia: "AF BD BT IN MV NP PK LK",
  southeast_asia: "BN KH ID LA MY MM PH SG TH TL VN",
  central_asia: "KZ KG TJ TM UZ",
  oceania: "AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU",
};
const REGION_OF = {};
for (const [region, list] of Object.entries(REGIONS)) for (const iso of list.split(" ")) {
  if (REGION_OF[iso]) throw new Error(`Pays dans deux régions : ${iso}`);
  REGION_OF[iso] = region;
}

const out = [];
for (const c of raw) {
  if (EXCLUDE.has(c.iso)) continue;
  const continent = CONTINENT[c.iso] ?? c.continents.find((x) => x !== "Eurasie") ?? c.continents[0];
  const capitals = CAPITAL[c.iso] ?? c.capitals;
  if (!capitals.length && !NO_CAPITAL_QUESTION.has(c.iso)) throw new Error(`Capitale manquante : ${c.iso}`);
  out.push({
    iso: c.iso,
    qid: c.qid,
    name: NAME[c.iso] ?? c.name,
    capitals,
    capitalQuestion: !NO_CAPITAL_QUESTION.has(c.iso),
    continent,
    region: REGION_OF[c.iso] ?? (() => { throw new Error(`Région manquante : ${c.iso}`); })(),
    population: c.population,
    tier: tierOf(c, continent),
    note: NOTE[c.iso] ?? null,
  });
}

await writeFile(join(root, "src", "data", "countries.json"), JSON.stringify(out, null, 1));

await mkdir(join(root, "public", "flags"), { recursive: true });
for (const c of out) {
  const f = c.iso.toLowerCase() + ".svg";
  await copyFile(join(root, "node_modules", "flag-icons", "flags", "4x3", f), join(root, "public", "flags", f));
}

const tiers = out.reduce((m, c) => ((m[c.tier] = (m[c.tier] ?? 0) + 1), m), {});
await writeFile(join(root, "public", "flags", "list.json"), JSON.stringify(out.map((c) => `/flags/${c.iso.toLowerCase()}.svg`)));
console.log(`${out.length} pays, répartition par difficulté :`, tiers);
