// Fiches des grandes organisations internationales (siège, date de création, rôle), depuis Wikipédia et Wikidata.
// Les organisations sont désignées par le titre exact de leur article Wikipédia (pas d'identifiant deviné).
// Usage : node scripts/build-institutions.mjs
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { root } from "./lib/env.mjs";

const GROUPS = {
  "Monde": ["Organisation des Nations unies", "Conseil de sécurité des Nations unies", "Cour internationale de justice", "Cour pénale internationale", "Organisation mondiale de la santé", "Organisation des Nations unies pour l'éducation, la science et la culture", "Fonds monétaire international", "Banque mondiale", "Organisation mondiale du commerce", "Organisation internationale de police criminelle", "Comité international de la Croix-Rouge"],
  "Europe": ["Union européenne", "Commission européenne", "Parlement européen", "Conseil européen", "Banque centrale européenne", "Cour de justice de l'Union européenne", "Conseil de l'Europe", "Cour européenne des droits de l'homme"],
  "Afrique et monde arabe": ["Union africaine", "Ligue arabe", "Communauté économique des États de l'Afrique de l'Ouest", "Union du Maghreb arabe", "Conseil de coopération du Golfe"],
  "Asie, Amériques, Océanie": ["Association des nations de l'Asie du Sud-Est", "Organisation de coopération de Shanghai", "Organisation des États américains", "Marché commun du Sud", "Forum des îles du Pacifique"],
  "Sécurité, économie et langues": ["Organisation du traité de l'Atlantique nord", "Organisation des pays exportateurs de pétrole", "Organisation de coopération et de développement économiques", "Groupe des vingt", "BRICS", "Organisation de la coopération islamique", "Commonwealth", "Organisation internationale de la francophonie"],
};

const UA = { "User-Agent": "Worldly/0.1 (educational app)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(url, a = 0) {
  await sleep(400);
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) });
  if ((r.status === 429 || r.status >= 500) && a < 5) {
    await sleep((Number(r.headers.get("retry-after")) || 8) * 1000);
    return api(url, a + 1);
  }
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

const out = [];
const failed = [];
for (const [group, titles] of Object.entries(GROUPS)) {
  for (const title of titles) {
    try {
      const pp = await api(`https://fr.wikipedia.org/w/api.php?format=json&formatversion=2&action=query&redirects=1&prop=pageprops|extracts&exintro=1&explaintext=1&exsentences=2&ppprop=wikibase_item&titles=${encodeURIComponent(title)}`);
      const page = pp.query.pages[0];
      const qid = page.pageprops?.wikibase_item;
      if (!qid) throw new Error("article introuvable");
      const e = (await api(`https://www.wikidata.org/w/api.php?format=json&action=wbgetentities&props=claims|labels&languages=fr&ids=${qid}`)).entities[qid];
      const ids = (p) => (e.claims?.[p] ?? []).filter((c) => c.rank !== "deprecated").map((c) => c.mainsnak.datavalue?.value?.id).filter(Boolean);
      const seatIds = ids("P159");
      const labels = seatIds.length ? (await api(`https://www.wikidata.org/w/api.php?format=json&action=wbgetentities&props=labels|claims&languages=fr|mul|en&ids=${seatIds.join("|")}`)).entities : {};
      // Siège désigné par un bâtiment : on ajoute la ville où il se trouve (P131), ex. « palais de la Paix (La Haye) »
      const BUILDING = /palais|bâtiment|espace|centre|siège|villa|headquarters|tour|building/i;
      const label = (x) => x?.labels?.fr?.value ?? x?.labels?.mul?.value ?? x?.labels?.en?.value;
      const parentIds = seatIds.filter((id) => BUILDING.test(label(labels[id]) ?? "")).map((id) => labels[id].claims?.P131?.[0]?.mainsnak.datavalue?.value?.id).filter(Boolean);
      const parents = parentIds.length ? (await api(`https://www.wikidata.org/w/api.php?format=json&action=wbgetentities&props=labels&languages=fr|mul|en&ids=${[...new Set(parentIds)].join("|")}`)).entities : {};
      const inception = e.claims?.P571?.[0]?.mainsnak.datavalue?.value?.time;
      const logo = e.claims?.P154?.[0]?.mainsnak.datavalue?.value;
      out.push({
        group,
        qid,
        name: page.title,
        short: e.labels?.fr?.value ?? page.title,
        seats: [...new Set(seatIds.map((id) => {
          const l = label(labels[id]);
          const parent = BUILDING.test(l ?? "") ? label(parents[labels[id].claims?.P131?.[0]?.mainsnak.datavalue?.value?.id]) : null;
          return l ? (parent ? `${l} (${parent})` : l) : null;
        }).filter(Boolean))],
        founded: inception ? Number(inception.slice(0, inception.indexOf("-", 1))) : null,
        summary: page.extract ?? null,
        logo: logo ? "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(logo.replace(/ /g, "_")) : null,
      });
      console.log(`✓ ${page.title} · siège : ${out.at(-1).seats.join(", ") || "—"} · ${out.at(-1).founded ?? "?"}`);
    } catch (err) {
      failed.push(`${title} (${err.message})`);
    }
  }
}
await writeFile(join(root, "src", "data", "institutions.json"), JSON.stringify({ fetchedAt: new Date().toISOString(), institutions: out }));
console.log(`\n${out.length} organisations enregistrées.` + (failed.length ? `\nÉchecs : ${failed.join(" | ")}` : ""));
