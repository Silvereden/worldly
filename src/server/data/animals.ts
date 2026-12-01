import "server-only";
import { cacheLife } from "next/cache";
import { getJson } from "./http";

// Animaux : Wikidata (identité, statut UICN, image), GBIF (classification, observations), Wikipédia (textes).
// Choix vérifiés le 30/11/2026 :
// - les mesures numériques de Wikidata (masse, taille) ne sont pas affichées : sans le sexe ou l'âge, elles sont ambiguës
//   (le lion a deux masses, 1,65 kg et 188 kg, sans précision) ;
// - les observations GBIF peuvent inclure des animaux captifs : c'est signalé sur la fiche.

const WD = "https://www.wikidata.org/w/api.php?format=json&origin=*";
const SPECIES = "Q7432";

type Claim = { mainsnak: { datavalue?: { value: unknown } } };
type Entity = {
  id: string;
  missing?: string;
  labels?: Record<string, { value: string }>;
  descriptions?: Record<string, { value: string }>;
  sitelinks?: Record<string, { title: string }>;
  claims?: Record<string, Claim[]>;
};

const claimValue = (e: Entity, p: string) => e.claims?.[p]?.[0]?.mainsnak.datavalue?.value;
const claimId = (e: Entity, p: string) => (claimValue(e, p) as { id?: string } | undefined)?.id;

async function entities(ids: string[], props = "labels|descriptions|claims|sitelinks"): Promise<Record<string, Entity>> {
  if (!ids.length) return {};
  const d = await getJson<{ entities: Record<string, Entity> }>(`${WD}&action=wbgetentities&ids=${ids.join("|")}&props=${props}&languages=fr|en&sitefilter=frwiki`);
  return d.entities;
}

async function gbifKingdom(key: string): Promise<string | undefined> {
  "use cache";
  cacheLife("weeks");
  try {
    return (await getJson<{ kingdom?: string }>(`https://api.gbif.org/v1/species/${key}`)).kingdom;
  } catch {
    return undefined;
  }
}

export type AnimalHit = { qid: string; name: string; scientific: string; image?: string };

/** Recherche d'espèces animales (rang « espèce », règne Animalia selon GBIF). */
export async function searchAnimals(query: string): Promise<AnimalHit[]> {
  "use cache";
  cacheLife("days");
  const q = query.trim().slice(0, 80);
  if (!q) return [];
  const s = await getJson<{ query: { search: { title: string }[] } }>(
    `${WD}&action=query&list=search&srlimit=20&srsearch=${encodeURIComponent(`${q} haswbstatement:P31=Q16521 haswbstatement:P105=${SPECIES}`)}`,
  );
  const ents = await entities(s.query.search.map((x) => x.title));
  const hits = await Promise.all(
    Object.values(ents).map(async (e): Promise<AnimalHit | null> => {
      const gbif = claimValue(e, "P846") as string | undefined;
      if (!gbif || (await gbifKingdom(gbif)) !== "Animalia") return null;
      const scientific = (claimValue(e, "P225") as string | undefined) ?? "";
      const image = claimValue(e, "P18") as string | undefined;
      return {
        qid: e.id,
        name: e.labels?.fr?.value ?? e.labels?.en?.value ?? scientific,
        scientific,
        image: image ? commonsFile(image) : undefined,
      };
    }),
  );
  // Ordre de pertinence de la recherche conservé
  const order = s.query.search.map((x) => x.title);
  return hits.filter((h): h is AnimalHit => !!h).sort((a, b) => order.indexOf(a.qid) - order.indexOf(b.qid)).slice(0, 12);
}

const commonsFile = (file: string) => "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(file.replace(/ /g, "_"));

// Noms français des grandes classes (affichés à côté du nom scientifique)
const CLASS_FR: Record<string, string> = {
  Mammalia: "Mammifères", Aves: "Oiseaux", Reptilia: "Reptiles", Squamata: "Squamates", Amphibia: "Amphibiens",
  Actinopterygii: "Poissons à nageoires rayonnées", Chondrichthyes: "Poissons cartilagineux", Insecta: "Insectes",
  Arachnida: "Arachnides", Malacostraca: "Crustacés", Cephalopoda: "Céphalopodes", Gastropoda: "Gastéropodes",
  Bivalvia: "Bivalves", Anthozoa: "Anthozoaires", Chordata: "Chordés", Arthropoda: "Arthropodes", Mollusca: "Mollusques",
  Cnidaria: "Cnidaires", Echinodermata: "Échinodermes",
};

export type Animal = {
  qid: string;
  name: string;
  scientific: string;
  description?: string;
  image?: string;
  iucn?: string; // libellé du statut UICN (Wikidata P141), ex. « espèce vulnérable »
  classification: { rank: string; name: string; fr?: string }[];
  gbifKey?: string;
  wikiTitle?: string;
};

export async function getAnimal(qid: string): Promise<Animal | null> {
  "use cache";
  cacheLife("days");
  const ents = await entities([qid]);
  const e = ents[qid];
  if (!e || e.missing !== undefined) return null;
  const gbifKey = claimValue(e, "P846") as string | undefined;
  if (!gbifKey) return null;
  const sp = await getJson<Record<string, string | undefined>>(`https://api.gbif.org/v1/species/${gbifKey}`).catch(() => null);
  if (!sp || sp.kingdom !== "Animalia") return null;

  const statusId = claimId(e, "P141");
  const status = statusId ? (await entities([statusId], "labels"))[statusId] : undefined;
  const image = claimValue(e, "P18") as string | undefined;
  const ranks: [string, string][] = [["Embranchement", "phylum"], ["Classe", "class"], ["Ordre", "order"], ["Famille", "family"], ["Genre", "genus"]];

  return {
    qid,
    name: e.labels?.fr?.value ?? e.labels?.en?.value ?? (claimValue(e, "P225") as string),
    scientific: (claimValue(e, "P225") as string | undefined) ?? sp.canonicalName ?? "",
    description: e.descriptions?.fr?.value,
    image: image ? commonsFile(image) : undefined,
    iucn: status ? (status.labels?.fr?.value ?? status.labels?.en?.value) : undefined,
    classification: ranks.filter(([, k]) => sp[k]).map(([rank, k]) => ({ rank, name: sp[k]!, fr: CLASS_FR[sp[k]!] })),
    gbifKey,
    wikiTitle: e.sitelinks?.frwiki?.title,
  };
}

/** Pays où l'espèce a été observée (observations humaines et automatiques recensées par GBIF). */
export async function getObservedCountries(gbifKey: string): Promise<{ iso: string; count: number }[]> {
  "use cache";
  cacheLife("weeks");
  const d = await getJson<{ facets?: { counts: { name: string; count: number }[] }[] }>(
    `https://api.gbif.org/v1/occurrence/search?taxonKey=${gbifKey}&basisOfRecord=HUMAN_OBSERVATION&basisOfRecord=MACHINE_OBSERVATION&occurrenceStatus=PRESENT&facet=country&facetLimit=300&limit=0`,
  );
  return (d.facets?.[0]?.counts ?? []).map((c) => ({ iso: c.name, count: c.count }));
}

export type ArticleSection = { title: string; text: string; anchor: string };

/** Texte de l'article Wikipédia découpé en sections (licence CC BY-SA, attribution affichée). */
export async function getArticleSections(title: string): Promise<ArticleSection[]> {
  "use cache";
  cacheLife("days");
  const d = await getJson<{ query?: { pages?: { extract?: string }[] } }>(
    `https://fr.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=wiki&redirects=1&format=json&formatversion=2&titles=${encodeURIComponent(title)}`,
  );
  const text = d.query?.pages?.[0]?.extract ?? "";
  const parts = text.split(/^== ([^=].*?) ==$/m);
  const out: ArticleSection[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const t = parts[i].trim();
    if (/^(notes|références|voir aussi|bibliographie|liens externes|articles connexes|annexes)/i.test(t)) continue;
    const body = parts[i + 1]
      .replace(/^=+ (.*?) =+$/gm, "\n$1 —")
      .replace(/\n{2,}/g, "\n")
      .trim();
    if (body.length > 80) out.push({ title: t, text: body, anchor: t.replace(/ /g, "_") });
  }
  return out;
}
