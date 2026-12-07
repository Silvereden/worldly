// Bilan de la collecte : volume par région d'origine des médias, pays les plus cités, agences repérées, flux en erreur.
// Usage : node scripts/ingest-report.mjs
import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "./lib/env.mjs";

const env = loadEnv();
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

async function all(table, select) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(select).range(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

const [items, links, outlets, countries, regions, feeds] = await Promise.all([
  all("raw_items", "id, outlet_id, wire_agency, lang"),
  all("raw_item_countries", "item_id, country"),
  all("outlets", "id, name, region"),
  all("countries", "iso2, name_fr, region"),
  all("regions", "code, name_fr, sort_order"),
  all("feeds", "id, url, outlet_id, active, consecutive_failures, last_error"),
]);
const outletById = new Map(outlets.map((o) => [o.id, o]));
const countryById = new Map(countries.map((c) => [c.iso2, c]));
const tally = (arr) => arr.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map());
const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);

console.log(`Articles collectés : ${items.length}\n`);

const byOrigin = tally(items.map((i) => outletById.get(i.outlet_id)?.region ?? "international"));
const byTopic = tally(links.map((l) => countryById.get(l.country)?.region));
console.log("Région".padEnd(32) + "Médias de la région".padStart(20) + "Articles qui en parlent".padStart(26));
for (const r of [...regions].sort((a, b) => a.sort_order - b.sort_order)) {
  console.log(r.name_fr.padEnd(32) + String(byOrigin.get(r.code) ?? 0).padStart(20) + String(byTopic.get(r.code) ?? 0).padStart(26));
}
console.log("International (ONU, OMS…)".padEnd(32) + String(byOrigin.get("international") ?? 0).padStart(20));

const tagged = new Set(links.map((l) => l.item_id)).size;
console.log(`\nArticles avec au moins un pays détecté : ${tagged} (${Math.round((tagged / items.length) * 100)} %)`);
console.log("Pays les plus cités : " + top(tally(links.map((l) => l.country)), 12).map(([c, n]) => `${countryById.get(c)?.name_fr} ${n}`).join(", "));
console.log("Langues : " + top(tally(items.map((i) => i.lang)), 10).map(([l, n]) => `${l} ${n}`).join(", "));
console.log("Agences de presse mentionnées : " + (top(tally(items.filter((i) => i.wire_agency).map((i) => i.wire_agency)), 10).map(([a, n]) => `${a} ${n}`).join(", ") || "aucune"));

const broken = feeds.filter((f) => f.consecutive_failures > 0 || !f.active);
console.log(`\nFlux en échec ou désactivés : ${broken.length}`);
for (const f of broken) console.log(`  - ${outletById.get(f.outlet_id)?.name} (${f.active ? "actif" : "désactivé"}, ${f.consecutive_failures} échec(s)) : ${f.last_error ?? "désactivé dans le registre"}`);
