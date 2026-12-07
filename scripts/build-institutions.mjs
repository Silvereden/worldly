// Fiches des grandes organisations internationales, depuis Wikipédia et Wikidata.
// Pour chacune : siège actuel, date de création, dirigeant actuel (fonction + personne), langues officielles,
// pays membres actuels. L'histoire, les objectifs et le fonctionnement sont lus dans l'article Wikipédia
// au moment de l'affichage (src/app/[lang]/institutions/[qid]).
// Les organisations sont désignées par le titre exact de leur article Wikipédia (pas d'identifiant deviné).
// Usage : node scripts/build-institutions.mjs
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { root } from "./lib/env.mjs";

const GROUPS = {
  "Monde": ["Organisation des Nations unies", "Conseil de sécurité des Nations unies", "Assemblée générale des Nations unies", "Cour internationale de justice", "Cour pénale internationale", "Organisation mondiale de la santé", "Organisation des Nations unies pour l'éducation, la science et la culture", "Fonds monétaire international", "Banque mondiale", "Organisation mondiale du commerce", "Organisation internationale du travail", "Haut Commissariat des Nations unies pour les réfugiés", "Organisation internationale de police criminelle", "Comité international de la Croix-Rouge"],
  "Europe": ["Union européenne", "Commission européenne", "Parlement européen", "Conseil européen", "Banque centrale européenne", "Cour de justice de l'Union européenne", "Conseil de l'Europe", "Cour européenne des droits de l'homme"],
  "Afrique et monde arabe": ["Union africaine", "Ligue arabe", "Communauté économique des États de l'Afrique de l'Ouest", "Communauté de développement d'Afrique australe", "Union du Maghreb arabe", "Conseil de coopération du Golfe"],
  "Asie, Amériques, Océanie": ["Association des nations de l'Asie du Sud-Est", "Organisation de coopération de Shanghai", "Coopération économique pour l'Asie-Pacifique", "Organisation des États américains", "Marché commun du Sud", "Forum des îles du Pacifique"],
  "Sécurité, économie et langues": ["Organisation du traité de l'Atlantique nord", "Organisation des pays exportateurs de pétrole", "Organisation de coopération et de développement économiques", "Groupe des vingt", "Groupe des sept", "BRICS", "Organisation de la coopération islamique", "Commonwealth", "Organisation internationale de la francophonie"],
};

const UA = { "User-Agent": "Worldly/0.1 (educational app)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(url, a = 0) {
  await sleep(450);
  const r = await fetch(url, { headers: { ...UA, Accept: "application/json, application/sparql-results+json" }, signal: AbortSignal.timeout(45000) }).catch(() => null);
  const text = r ? await r.text() : "";
  if ((!r || r.status === 429 || r.status >= 500 || text.startsWith("You are making too many")) && a < 6) {
    await sleep(((r && Number(r.headers.get("retry-after"))) || 8 * (a + 1)) * 1000);
    return api(url, a + 1);
  }
  if (!r?.ok) throw new Error(`${r?.status} ${url.slice(0, 80)}`);
  return JSON.parse(text);
}
const WD = "https://www.wikidata.org/w/api.php?format=json&action=wbgetentities&languages=fr|mul|en";
const label = (x) => x?.labels?.fr?.value ?? x?.labels?.mul?.value ?? x?.labels?.en?.value;
/** Déclarations actuelles : sans date de fin, rang « préféré » s'il y en a */
const current = (e, p) => {
  const cs = (e?.claims?.[p] ?? []).filter((c) => c.rank !== "deprecated" && !c.qualifiers?.P582);
  const pref = cs.filter((c) => c.rank === "preferred");
  return [...new Set((pref.length ? pref : cs).map((c) => c.mainsnak.datavalue?.value?.id).filter(Boolean))];
};
const commons = (f) => (f ? "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(f.replace(/ /g, "_")) : null);

const countries = JSON.parse(await readFile(join(root, "src", "data", "countries.json"), "utf8"));
const isoByQid = new Map(countries.map((c) => [c.qid, c.iso]));
const VALUES = countries.map((c) => "wd:" + c.qid).join(" ");
const BUILDING = /palais|bâtiment|espace|centre|siège|villa|headquarters|tour|building|immeuble/i;

const out = [];
const failed = [];
for (const [group, titles] of Object.entries(GROUPS)) {
  for (const title of titles) {
    try {
      const pp = await api(`https://fr.wikipedia.org/w/api.php?format=json&formatversion=2&action=query&redirects=1&prop=pageprops|extracts&exintro=1&explaintext=1&exsentences=3&ppprop=wikibase_item&titles=${encodeURIComponent(title)}`);
      const page = pp.query.pages[0];
      const qid = page.pageprops?.wikibase_item;
      if (!qid) throw new Error("article introuvable");
      const e = (await api(`${WD}&props=claims|labels&ids=${qid}`)).entities[qid];

      // Siège (ville du bâtiment si besoin), langues, fonction dirigeante
      const seatIds = current(e, "P159");
      const langIds = current(e, "P37");
      const officeIds = current(e, "P2388");
      const direct = [...current(e, "P488"), ...current(e, "P1037")];
      const refIds = [...new Set([...seatIds, ...langIds, ...officeIds, ...direct])];
      const refs = refIds.length ? (await api(`${WD}&props=labels|claims&ids=${refIds.join("|")}`)).entities : {};
      const parentIds = seatIds.filter((id) => BUILDING.test(label(refs[id]) ?? "")).map((id) => current(refs[id], "P131")[0]).filter(Boolean);
      // Titulaire actuel de la fonction dirigeante : P1308 sur l'élément de la fonction, sinon les personnes
      // qui occupent cette fonction (P39) sans date de fin, la prise de fonction la plus récente d'abord.
      const holderOf = {};
      for (const o of officeIds) {
        // Plusieurs titulaires sans date de fin (Wikidata pas à jour) : on garde la prise de fonction la plus récente
        const holders = (refs[o]?.claims?.P1308 ?? []).filter((c) => c.rank !== "deprecated" && !c.qualifiers?.P582);
        holders.sort((a, b) => (b.qualifiers?.P580?.[0]?.datavalue?.value?.time ?? "").localeCompare(a.qualifiers?.P580?.[0]?.datavalue?.value?.time ?? ""));
        let h = holders.slice(0, 1).map((c) => c.mainsnak.datavalue?.value?.id).filter(Boolean);
        if (!h.length) {
          const q = await api("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(`SELECT ?p ?start WHERE { hint:Query hint:optimizer "None" . ?s ps:P39 wd:${o} . ?p p:P39 ?s . ?p wdt:P31 wd:Q5 . FILTER NOT EXISTS { ?s pq:P582 [] } FILTER NOT EXISTS { ?p wdt:P570 [] } OPTIONAL { ?s pq:P580 ?start } } ORDER BY DESC(?start) LIMIT 1`));
          h = q.results.bindings.map((b) => b.p.value.split("/").pop());
        }
        holderOf[o] = h;
      }
      const holderIds = Object.values(holderOf).flat();
      const more = [...new Set([...parentIds, ...holderIds])];
      const extra = more.length ? (await api(`${WD}&props=labels|claims&ids=${more.join("|")}`)).entities : {};
      const seats = [...new Set(seatIds.map((id) => {
        const l = label(refs[id]);
        const parent = BUILDING.test(l ?? "") ? label(extra[current(refs[id], "P131")[0]]) : null;
        return l ? (parent ? `${l} (${parent})` : l) : null;
      }).filter(Boolean))];
      const leaders = [
        ...officeIds.flatMap((o) => holderOf[o].map((h) => ({ office: label(refs[o]) ?? null, qid: h, name: label(extra[h]), image: commons(extra[h]?.claims?.P18?.[0]?.mainsnak.datavalue?.value) }))),
        ...(officeIds.length ? [] : direct.map((h) => ({ office: null, qid: h, name: label(refs[h]), image: commons(refs[h]?.claims?.P18?.[0]?.mainsnak.datavalue?.value) }))),
      ].filter((l) => l.name);

      // Pays membres actuels (parmi les 194 pays de Worldly)
      const m = await api("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(`SELECT DISTINCT ?c WHERE { VALUES ?c { ${VALUES} } ?c p:P463 ?s . ?s ps:P463 wd:${qid} . FILTER NOT EXISTS { ?s pq:P582 [] } FILTER NOT EXISTS { ?s wikibase:rank wikibase:DeprecatedRank } }`));
      const members = m.results.bindings.map((b) => isoByQid.get(b.c.value.split("/").pop())).filter(Boolean).sort();

      const inception = e.claims?.P571?.[0]?.mainsnak.datavalue?.value?.time;
      out.push({
        group,
        qid,
        name: page.title,
        short: label(e) ?? page.title,
        seats,
        founded: inception ? Number(inception.slice(0, inception.indexOf("-", 1))) : null,
        summary: page.extract ?? null,
        logo: commons(e.claims?.P154?.[0]?.mainsnak.datavalue?.value),
        languages: langIds.map((id) => label(refs[id])).filter(Boolean),
        leaders,
        members,
      });
      const o = out.at(-1);
      console.log(`✓ ${o.name} · siège : ${o.seats.join(", ") || "—"} · ${o.founded ?? "?"} · ${o.members.length} membres · ${o.languages.length} langues · dirigeant : ${o.leaders.map((l) => `${l.name}${l.office ? ` (${l.office})` : ""}`).join(", ") || "—"}`);
    } catch (err) {
      failed.push(`${title} (${err.message})`);
      console.log(`✗ ${title} : ${err.message}`);
    }
  }
}
await writeFile(join(root, "src", "data", "institutions.json"), JSON.stringify({ fetchedAt: new Date().toISOString(), institutions: out }));
console.log(`\n${out.length} organisations enregistrées.` + (failed.length ? `\nÉchecs : ${failed.join(" | ")}` : ""));
