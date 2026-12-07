import "server-only";
import { cacheLife } from "next/cache";
import { COUNTRIES } from "@/lib/countries";
import { USER_AGENT } from "./http";
import detailsSnapshot from "@/data/snapshots/country-details.json";
import leadersSnapshot from "@/data/snapshots/leaders.json";

// Wikidata (CC0). Les requêtes portent sur les 194 pays à la fois et sont mises en cache 1 jour.

type Binding = Record<string, { value: string } | undefined>;

async function sparql(query: string, attempt = 0): Promise<Binding[]> {
  const res = await fetch("https://query.wikidata.org/sparql", {
    method: "POST",
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/sparql-results+json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "query=" + encodeURIComponent(query),
    signal: AbortSignal.timeout(30000),
  });
  // Wikidata limite les requêtes simultanées : une nouvelle tentative courte. En cas d'échec, les fonctions
  // globales se rabattent sur la dernière copie enregistrée (src/data/snapshots).
  if ((res.status === 429 || res.status >= 500) && attempt < 1) {
    const wait = Number(res.headers.get("retry-after")) || 2 ** attempt * 3;
    await new Promise((r) => setTimeout(r, Math.min(wait, 5) * 1000));
    return sparql(query, attempt + 1);
  }
  if (!res.ok) throw new Error(`Wikidata a répondu ${res.status}`);
  return (await res.json()).results.bindings;
}

const qid = (uri?: string) => uri?.split("/").pop() ?? "";
const VALUES = () => COUNTRIES.map((c) => `wd:${c.qid}`).join(" ");

export type CountryDetails = {
  languages: string[];
  currencies: string[];
  government: string[];
  wikiTitle?: string;
};

/**
 * Langues officielles, monnaies et forme de gouvernement : seulement les déclarations en vigueur
 * (sans date de fin, non dépréciées). Une petite requête par propriété : une seule grosse requête
 * avec le service de libellés dépassait le délai de Wikidata (502 après 37 s, mesuré le 30/11/2026).
 */
export async function fetchCountryDetails(): Promise<Record<string, CountryDetails>> {
  const values = VALUES();
  const byQid = new Map(COUNTRIES.map((c) => [c.qid, c.iso]));
  const out: Record<string, CountryDetails> = {};
  for (const c of COUNTRIES) out[c.iso] = { languages: [], currencies: [], government: [] };

  const fields = [
    ["P37", "languages"],
    ["P38", "currencies"],
    ["P122", "government"],
  ] as const;
  for (const [prop, field] of fields) {
    // « mul » : beaucoup d'éléments (l'euro, par exemple) n'ont qu'un libellé multilingue, sans libellé « fr ».
    const rows = await sparql(`SELECT ?c ?x ?fr ?mul WHERE {
      VALUES ?c { ${values} }
      ?c p:${prop} ?s . ?s ps:${prop} ?x .
      FILTER NOT EXISTS { ?s pq:P582 [] } FILTER NOT EXISTS { ?s wikibase:rank wikibase:DeprecatedRank }
      OPTIONAL { ?x rdfs:label ?fr FILTER(LANG(?fr) = "fr") }
      OPTIONAL { ?x rdfs:label ?mul FILTER(LANG(?mul) = "mul") } }`);
    for (const r of rows) {
      const iso = byQid.get(qid(r.c?.value));
      const label = r.fr?.value ?? r.mul?.value;
      if (iso && label && !out[iso][field].includes(label)) out[iso][field].push(label);
    }
  }
  const articles = await sparql(`SELECT ?c ?article WHERE { VALUES ?c { ${values} } ?article schema:about ?c ; schema:isPartOf <https://fr.wikipedia.org/> }`);
  for (const r of articles) {
    const iso = byQid.get(qid(r.c?.value));
    if (iso && r.article?.value) out[iso].wikiTitle = decodeURIComponent(r.article.value.split("/wiki/")[1] ?? "");
  }
  return out;
}

export type Role = "head_of_state" | "head_of_government";
export type Leader = { qid: string; name: string; image?: string; start?: string };
export type LeaderSlot = {
  country: string;
  role: Role;
  status: "ok" | "to_verify" | "missing";
  leader?: Leader; // si status = ok
  candidates?: Leader[]; // si status = to_verify : plusieurs personnes indiquées
};

/**
 * Dirigeants actuels. Règle (constatée sur les données réelles, voir ARCHITECTURE §5) :
 * 1. On part des valeurs « meilleur rang » de Wikidata (P35 chef d'État, P6 chef du gouvernement), personnes vivantes.
 * 2. Une seule personne : retenue. Plusieurs : on garde celle dont la prise de fonction (P39 + P580) est la plus récente,
 *    seulement si elle est unique. Sinon « à vérifier » (cas réels : présidences collégiales, données en retard).
 */
export async function fetchLeaders(): Promise<LeaderSlot[]> {
  const values = VALUES();
  const best = await sparql(`SELECT ?c ?role ?person ?personLabel ?image WHERE {
      VALUES ?c { ${values} }
      { ?c wdt:P35 ?person . BIND("head_of_state" AS ?role) } UNION { ?c wdt:P6 ?person . BIND("head_of_government" AS ?role) }
      FILTER NOT EXISTS { ?person wdt:P570 [] }
      OPTIONAL { ?person wdt:P18 ?image }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,mul,en". } }`);
  const offices = await sparql(`SELECT ?c ?role ?office WHERE {
      VALUES ?c { ${values} }
      { ?c wdt:P1906 ?office . BIND("head_of_state" AS ?role) } UNION { ?c wdt:P1313 ?office . BIND("head_of_government" AS ?role) } }`);
  const officeValues = [...new Set(offices.map((o) => "wd:" + qid(o.office?.value)))].join(" ");
  const holders = officeValues
    ? await sparql(`SELECT ?office ?person ?start WHERE {
        VALUES ?office { ${officeValues} }
        ?st ps:P39 ?office . ?person p:P39 ?st .
        FILTER NOT EXISTS { ?st pq:P582 [] } FILTER NOT EXISTS { ?st wikibase:rank wikibase:DeprecatedRank }
        OPTIONAL { ?st pq:P580 ?start } }`)
    : [];

  const officesOf = new Map<string, string[]>();
  for (const o of offices) {
    const k = qid(o.c?.value) + "|" + o.role?.value;
    officesOf.set(k, [...(officesOf.get(k) ?? []), qid(o.office?.value)]);
  }
  const startOf = new Map<string, string>();
  for (const h of holders) {
    const k = qid(h.office?.value) + "|" + qid(h.person?.value);
    const s = h.start?.value;
    if (s && (!startOf.has(k) || s > startOf.get(k)!)) startOf.set(k, s);
  }
  const groups = new Map<string, Map<string, Leader>>();
  for (const b of best) {
    const c = qid(b.c?.value);
    const k = c + "|" + b.role?.value;
    const person = qid(b.person?.value);
    const start = (officesOf.get(k) ?? []).map((o) => startOf.get(o + "|" + person)).filter((s): s is string => !!s).sort().pop();
    const g = groups.get(k) ?? new Map<string, Leader>();
    g.set(person, {
      qid: person,
      name: b.personLabel?.value ?? person,
      image: b.image?.value?.replace(/^http:/, "https:"),
      start: start?.slice(0, 10),
    });
    groups.set(k, g);
  }

  const slots: LeaderSlot[] = [];
  for (const country of COUNTRIES) {
    for (const role of ["head_of_state", "head_of_government"] as const) {
      const cands = [...(groups.get(country.qid + "|" + role)?.values() ?? [])];
      if (!cands.length) slots.push({ country: country.iso, role, status: "missing" });
      else if (cands.length === 1) slots.push({ country: country.iso, role, status: "ok", leader: cands[0] });
      else {
        const dated = cands.filter((c) => c.start).sort((a, b) => (a.start! < b.start! ? 1 : -1));
        if (dated.length && (dated.length === 1 || dated[0].start !== dated[1].start))
          slots.push({ country: country.iso, role, status: "ok", leader: dated[0] });
        else slots.push({ country: country.iso, role, status: "to_verify", candidates: cands });
      }
    }
  }
  return slots;
}

/** Miniature d'une image de Wikimedia Commons. */
export function commonsThumb(fileUrl: string, width: number) {
  return fileUrl.includes("Special:FilePath") ? `${fileUrl}?width=${width}` : fileUrl;
}

export type Person = { qid: string; name: string; description?: string; wikiTitle?: string; image?: string };

/** Libellé, description et article Wikipédia en français d'une personne. */
export async function getPerson(personQid: string, lang = "fr"): Promise<Person | null> {
  "use cache";
  cacheLife("days");
  const res = await fetch(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&ids=${encodeURIComponent(personQid)}&props=labels|descriptions|sitelinks|claims&languages=${lang}|mul|en&sitefilter=${lang}wiki`,
    { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(20000) },
  );
  if (!res.ok) return null;
  const e = (await res.json()).entities?.[personQid];
  if (!e || e.missing !== undefined) return null;
  const file: string | undefined = e.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
  return {
    qid: personQid,
    name: e.labels?.[lang]?.value ?? e.labels?.mul?.value ?? e.labels?.en?.value ?? personQid,
    description: e.descriptions?.[lang]?.value,
    wikiTitle: e.sitelinks?.[`${lang}wiki`]?.title,
    image: file ? "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(file.replace(/ /g, "_")) : undefined,
  };
}

export type PastLeader = { qid: string; name: string; role: Role; start?: string; end?: string };

/**
 * Dirigeants successifs d'un pays (chef de l'État et chef du gouvernement), d'après les fonctions P39 de Wikidata.
 * Seules les vraies personnes (P31 = être humain) sont gardées : Wikidata contient aussi des personnages de fiction
 * qui « occupent » ces fonctions (ex. le président de la série « Baron Noir », constaté le 30/11/2026).
 */
export async function getPastLeaders(countryQid: string, lang = "fr"): Promise<PastLeader[]> {
  "use cache";
  cacheLife("days");
  // Sans service de libellés (trop lent quand Wikidata est chargé) : les noms viennent ensuite de l'API wbgetentities.
  // L'ordre imposé (hint) part de la fonction et non de toutes les personnes : 65 s → 2 s (mesuré le 30/11/2026).
  const rows = await sparql(`SELECT ?role ?person ?start ?end WHERE {
    hint:Query hint:optimizer "None" .
    { wd:${countryQid} wdt:P1906 ?office . BIND("head_of_state" AS ?role) } UNION { wd:${countryQid} wdt:P1313 ?office . BIND("head_of_government" AS ?role) }
    ?st ps:P39 ?office . ?person p:P39 ?st . ?person wdt:P31 wd:Q5 .
    FILTER NOT EXISTS { ?st wikibase:rank wikibase:DeprecatedRank }
    OPTIONAL { ?st pq:P580 ?start } OPTIONAL { ?st pq:P582 ?end } }`);
  const ids = [...new Set(rows.map((r) => qid(r.person?.value)))];
  const names = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 50) {
    const res = await fetch(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels&languages=${lang}|mul|en&ids=${ids.slice(i, i + 50).join("|")}`,
      { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(20000) },
    );
    if (!res.ok) throw new Error(`Wikidata a répondu ${res.status}`);
    const ents = (await res.json()).entities as Record<string, { labels?: Record<string, { value: string }> }>;
    for (const [id, e] of Object.entries(ents)) {
      const label = e.labels?.[lang]?.value ?? e.labels?.mul?.value ?? e.labels?.en?.value;
      if (label) names.set(id, label);
    }
  }
  const seen = new Set<string>();
  const out: PastLeader[] = [];
  for (const r of rows) {
    const id = qid(r.person?.value);
    const name = names.get(id);
    const p: PastLeader = { qid: id, name: name ?? id, role: r.role?.value as Role, start: r.start?.value?.slice(0, 10), end: r.end?.value?.slice(0, 10) };
    const key = `${p.qid}|${p.role}|${p.start}`;
    if (name && !seen.has(key)) {
      seen.add(key);
      out.push(p);
    }
  }
  return out.sort((a, b) => (b.start ?? "").localeCompare(a.start ?? ""));
}

export type FlagPeriod = { image: string; start?: string; end?: string };
export type CountryHistory = { flags: FlagPeriod[]; historyArticle?: string };

/** Drapeaux successifs (P41 avec dates) et article « Histoire de … » de Wikipédia (P2184). */
export async function getCountryHistory(countryQid: string, lang = "fr"): Promise<CountryHistory> {
  "use cache";
  cacheLife("days");
  const [flags, hist] = await Promise.all([
    sparql(`SELECT ?img ?start ?end WHERE { wd:${countryQid} p:P41 ?s . ?s ps:P41 ?img .
      FILTER NOT EXISTS { ?s wikibase:rank wikibase:DeprecatedRank } OPTIONAL { ?s pq:P580 ?start } OPTIONAL { ?s pq:P582 ?end } }`),
    sparql(`SELECT ?article WHERE { wd:${countryQid} wdt:P2184 ?h . ?article schema:about ?h ; schema:isPartOf <https://${lang}.wikipedia.org/> } LIMIT 1`),
  ]);
  const unique = new Map<string, FlagPeriod>();
  for (const f of flags) {
    const image = f.img?.value?.replace(/^http:/, "https:") ?? "";
    const p = { image, start: f.start?.value?.slice(0, 10), end: f.end?.value?.slice(0, 10) };
    unique.set(`${image}|${p.start}|${p.end}`, p);
  }
  return {
    flags: [...unique.values()].sort((a, b) => (a.start ?? "9999").localeCompare(b.start ?? "9999")),
    historyArticle: hist[0]?.article?.value ? decodeURIComponent(hist[0].article.value.split("/wiki/")[1] ?? "") : undefined,
  };
}

// ─── Copies de secours ───────────────────────────────────────────────────────
// Le service de requêtes de Wikidata est parfois saturé (requêtes de plus de 60 s constatées le 30/11/2026).
// Si la version en direct échoue, on sert la dernière copie enregistrée (npm run snapshot), avec sa date,
// et on réessaiera dans l'heure.
type Snapshot<T> = { fetchedAt: string; data: T };
export type WithDate<T> = { data: T; fetchedAt: string; fromSnapshot: boolean };

export async function getCountryDetails(): Promise<WithDate<Record<string, CountryDetails>>> {
  "use cache";
  try {
    const data = await fetchCountryDetails();
    cacheLife("days");
    return { data, fetchedAt: new Date().toISOString(), fromSnapshot: false };
  } catch {
    cacheLife("hours");
    const s = detailsSnapshot as Snapshot<Record<string, CountryDetails>>;
    return { data: s.data, fetchedAt: s.fetchedAt, fromSnapshot: true };
  }
}

export async function getLeadersWithDate(): Promise<WithDate<LeaderSlot[]>> {
  "use cache";
  try {
    const data = await fetchLeaders();
    cacheLife("days");
    return { data, fetchedAt: new Date().toISOString(), fromSnapshot: false };
  } catch {
    cacheLife("hours");
    const s = leadersSnapshot as Snapshot<LeaderSlot[]>;
    return { data: s.data, fetchedAt: s.fetchedAt, fromSnapshot: true };
  }
}

export async function getLeaders(): Promise<LeaderSlot[]> {
  return (await getLeadersWithDate()).data;
}

export type EntityInfo = { label?: string; description?: string; wiki?: string };

/** Libellé, description et article Wikipédia d'éléments Wikidata, dans une langue (traduction des données précalculées). */
export async function entityInfo(ids: string[], lang: string): Promise<Record<string, EntityInfo>> {
  "use cache";
  cacheLife("days");
  const out: Record<string, EntityInfo> = {};
  const unique = [...new Set(ids.filter((id) => /^Q\d+$/.test(id)))];
  for (let i = 0; i < unique.length; i += 50) {
    const res = await fetch(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|descriptions|sitelinks&languages=${lang}|mul&sitefilter=${lang}wiki&ids=${unique.slice(i, i + 50).join("|")}`,
      { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(20000) },
    );
    if (!res.ok) throw new Error(`Wikidata a répondu ${res.status}`);
    const ents = (await res.json()).entities as Record<string, { labels?: Record<string, { value: string }>; descriptions?: Record<string, { value: string }>; sitelinks?: Record<string, { title: string }> }>;
    for (const [id, e] of Object.entries(ents)) {
      out[id] = { label: e.labels?.[lang]?.value ?? e.labels?.mul?.value, description: e.descriptions?.[lang]?.value, wiki: e.sitelinks?.[`${lang}wiki`]?.title };
    }
  }
  return out;
}

/** Langues officielles, monnaies et forme de l'État d'un pays, avec leurs libellés dans la langue demandée. */
export async function getCountryFactsIn(countryQid: string, lang: string): Promise<{ languages: string[]; currencies: string[]; government: string[]; headOfState?: string; headOfGovernment?: string; wiki?: string }> {
  "use cache";
  cacheLife("days");
  const res = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|sitelinks&sitefilter=${lang}wiki&ids=${countryQid}`, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Wikidata a répondu ${res.status}`);
  const e = (await res.json()).entities[countryQid] as { claims?: Record<string, { rank: string; qualifiers?: Record<string, unknown>; mainsnak: { datavalue?: { value?: { id?: string } } } }[]>; sitelinks?: Record<string, { title: string }> };
  const current = (p: string) => (e.claims?.[p] ?? []).filter((c) => c.rank !== "deprecated" && !c.qualifiers?.P582).map((c) => c.mainsnak.datavalue?.value?.id).filter((x): x is string => !!x);
  const ids = { languages: current("P37"), currencies: current("P38"), government: current("P122"), offices: [...current("P1906").slice(0, 1), ...current("P1313").slice(0, 1)] };
  const info = await entityInfo([...ids.languages, ...ids.currencies, ...ids.government, ...ids.offices], lang);
  const lbl = (list: string[]) => [...new Set(list.map((id) => info[id]?.label).filter((x): x is string => !!x))];
  return {
    languages: lbl(ids.languages),
    currencies: lbl(ids.currencies),
    government: lbl(ids.government),
    headOfState: lbl(current("P1906"))[0],
    headOfGovernment: lbl(current("P1313"))[0],
    wiki: e.sitelinks?.[`${lang}wiki`]?.title };
}
