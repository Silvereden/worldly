// Précalcule, pour chaque pays, son histoire (guerres, révolutions, personnages) et son organisation politique.
// Écrit src/data/countries/<ISO>.json. Usage : node scripts/build-country-knowledge.mjs [MA FR US …] (tous par défaut)
//
// Méthode (vérifiée le 07/12/2026, voir docs/ARCHITECTURE.md) :
// - on part des liens de l'article « Histoire de … » de Wikipédia (choisis par ses rédacteurs) ;
// - Wikidata dit ce qu'est chaque lien (guerre, bataille, révolution, coup d'État, traité… ou personne) ;
// - on ne garde que les pages dont l'article Wikipédia renvoie lui-même vers l'article du pays (sinon : bruit,
//   ex. Caligula ou Verdun dans « Histoire du Maroc ») ;
// - les personnages étrangers sont gardés et signalés : ils montrent les relations entre pays.
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { join } from "node:path";
import { root } from "./lib/env.mjs";

const UA = { "User-Agent": "Worldly/0.1 (educational app)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(url, attempt = 0) {
  await sleep(350);
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(45000) }).catch((e) => ({ ok: false, status: 0, e }));
  if ((!r.ok && (r.status === 0 || r.status === 429 || r.status >= 500)) && attempt < 6) {
    await sleep(((r.headers && Number(r.headers.get("retry-after"))) || 6 * (attempt + 1)) * 1000);
    return api(url, attempt + 1);
  }
  if (!r.ok) throw new Error(`${new URL(url).host} : ${r.status}`);
  const text = await r.text();
  if (text.startsWith("You are making too many requests")) {
    await sleep(15000);
    return api(url, attempt + 1);
  }
  return JSON.parse(text);
}
const WP = "https://fr.wikipedia.org/w/api.php?format=json&formatversion=2&";
const WD = "https://www.wikidata.org/w/api.php?format=json&";
const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

async function entities(ids, props, extra = "") {
  const out = {};
  for (const c of chunks([...new Set(ids)], 50)) Object.assign(out, (await api(`${WD}action=wbgetentities&props=${props}&languages=fr&ids=${c.join("|")}${extra}`)).entities);
  return out;
}
const claim = (e, p) => e?.claims?.[p]?.[0]?.mainsnak.datavalue?.value;
const claimIds = (e, p) => (e?.claims?.[p] ?? []).filter((c) => c.rank !== "deprecated").map((c) => c.mainsnak.datavalue?.value?.id).filter(Boolean);
const year = (e, p) => {
  const t = claim(e, p)?.time;
  if (!t) return null;
  const y = Number(t.slice(0, t.indexOf("-", 1)));
  return Number.isFinite(y) ? y : null;
};

const EVENT_TYPES = /guerre|bataille|révolution|coup d'État|insurrection|rébellion|conflit|révolte|soulèvement|campagne militaire|massacre|génocide|traité|accord|indépendance|siège|invasion|conquête|protectorat|marche/i;
const SKIP_TITLES = /^(Liste|Chronologie|Histoire)\b/;

const countries = JSON.parse(await readFile(join(root, "src", "data", "countries.json"), "utf8"));
const details = JSON.parse(await readFile(join(root, "src", "data", "snapshots", "country-details.json"), "utf8")).data;
const qidToIso = new Map(countries.map((c) => [c.qid, c.iso]));
const wanted = process.argv.slice(2).map((s) => s.toUpperCase());
const force = wanted.length > 0;
const list = wanted.length ? countries.filter((c) => wanted.includes(c.iso)) : countries;
await mkdir(join(root, "src", "data", "countries"), { recursive: true });

for (const c of list) {
  const file = join(root, "src", "data", "countries", `${c.iso}.json`);
  if (!force && (await access(file).then(() => true, () => false))) continue; // reprise après interruption
  const t0 = Date.now();
  try {
    const countryTitle = details[c.iso]?.wikiTitle;
    const ent = (await entities([c.qid], "claims|sitelinks", "&sitefilter=frwiki"))[c.qid];

    // ─── Politique ───
    const legIds = claimIds(ent, "P194");
    const legs = legIds.length ? await entities(legIds, "labels|claims|sitelinks", "&sitefilter=frwiki") : {};
    const partIds = Object.values(legs).flatMap((l) => claimIds(l, "P527"));
    const offIds = [...claimIds(ent, "P1906"), ...claimIds(ent, "P1313")];
    const labels = await entities([...partIds, ...offIds], "labels|sitelinks", "&sitefilter=frwiki");
    const lbl = (id, from = labels) => from[id]?.labels?.fr?.value;
    const wiki = (e) => e?.sitelinks?.frwiki?.title ?? null;
    const politics = {
      legislatures: legIds.map((id) => ({
        qid: id,
        name: lbl(id, legs),
        wiki: wiki(legs[id]),
        chambers: claimIds(legs[id], "P527").map((p) => ({ qid: p, name: lbl(p), wiki: wiki(labels[p]) })).filter((x) => x.name),
      })).filter((x) => x.name),
      headOfStateTitle: claimIds(ent, "P1906").map((id) => lbl(id)).filter(Boolean)[0] ?? null,
      headOfGovernmentTitle: claimIds(ent, "P1313").map((id) => lbl(id)).filter(Boolean)[0] ?? null,
    };

    // ─── Histoire ───
    const histQid = claimIds(ent, "P2184")[0];
    const histTitle = histQid ? wiki((await entities([histQid], "sitelinks", "&sitefilter=frwiki"))[histQid]) : null;
    const events = [];
    const people = [];
    if (histTitle && countryTitle) {
      let pages = [];
      let cont = "";
      do {
        const d = await api(`${WP}action=query&redirects=1&generator=links&gplnamespace=0&gpllimit=max&prop=pageprops&ppprop=wikibase_item&titles=${encodeURIComponent(histTitle)}${cont}`);
        pages.push(...(d.query?.pages ?? []));
        cont = d.continue ? Object.entries(d.continue).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join("") : "";
      } while (cont && pages.length < 2500);
      pages = pages.filter((p) => p.pageprops?.wikibase_item && !SKIP_TITLES.test(p.title));
      const ents = await entities(pages.map((p) => p.pageprops.wikibase_item), "claims|descriptions|sitelinks");
      const typeIds = [...new Set(Object.values(ents).flatMap((e) => claimIds(e, "P31")))];
      const types = await entities(typeIds, "labels");
      const candidates = [];
      for (const p of pages) {
        const e = ents[p.pageprops.wikibase_item];
        if (!e) continue;
        const t = claimIds(e, "P31");
        if (t.includes("Q5")) candidates.push({ kind: "person", title: p.title, e });
        else {
          const typeLabel = t.map((id) => types[id]?.labels?.fr?.value).find((l) => l && EVENT_TYPES.test(l));
          if (typeLabel) candidates.push({ kind: "event", title: p.title, e, typeLabel });
        }
      }
      // Pertinence : l'article du candidat renvoie-t-il vers l'article du pays ?
      const relevant = new Set();
      for (const ch of chunks(candidates.map((x) => x.title), 50)) {
        const d = await api(`${WP}action=query&prop=links&pllimit=max&plnamespace=0&pltitles=${encodeURIComponent(countryTitle)}&titles=${encodeURIComponent(ch.join("|"))}`);
        for (const pg of d.query?.pages ?? []) if (pg.links?.length) relevant.add(pg.title);
      }
      for (const x of candidates.filter((x) => relevant.has(x.title))) {
        const popularity = Object.keys(x.e.sitelinks ?? {}).length;
        if (x.kind === "event") {
          const start = year(x.e, "P580") ?? year(x.e, "P585") ?? year(x.e, "P571");
          events.push({ qid: x.e.id, title: x.title, type: x.typeLabel, start, end: year(x.e, "P582"), popularity, description: x.e.descriptions?.fr?.value ?? null });
        } else {
          const nat = claimIds(x.e, "P27");
          const natIso = nat.map((q) => qidToIso.get(q)).filter(Boolean);
          const image = claim(x.e, "P18");
          people.push({
            qid: x.e.id,
            title: x.title,
            description: x.e.descriptions?.fr?.value ?? null,
            birth: year(x.e, "P569"),
            death: year(x.e, "P570"),
            nationalities: natIso,
            foreign: natIso.length > 0 && !natIso.includes(c.iso),
            image: image ? "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(image.replace(/ /g, "_")) : null,
            popularity,
          });
        }
      }
    }
    // Les plus connus d'abord pour la sélection, puis ordre chronologique pour l'affichage
    const topEvents = events.sort((a, b) => b.popularity - a.popularity).slice(0, 60).sort((a, b) => (a.start ?? 9999) - (b.start ?? 9999));
    const topPeople = people.sort((a, b) => b.popularity - a.popularity).slice(0, 40).sort((a, b) => (a.birth ?? 9999) - (b.birth ?? 9999));

    await writeFile(file, JSON.stringify({ iso: c.iso, fetchedAt: new Date().toISOString(), historyArticle: histTitle, politics, events: topEvents, people: topPeople }));
    console.log(`✓ ${c.iso} ${c.name} : ${topEvents.length} événements, ${topPeople.length} personnages (${topPeople.filter((p) => p.foreign).length} étrangers), parlement : ${politics.legislatures.map((l) => l.name).join(", ") || "—"} · ${Math.round((Date.now() - t0) / 1000)} s`);
  } catch (e) {
    console.log(`✗ ${c.iso} ${c.name} : ${e.message}`);
  }
}
