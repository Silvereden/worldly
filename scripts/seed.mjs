// Remplit le référentiel : les 194 pays (avec noms anglais depuis Wikidata) et le registre des sources.
// Idempotent : peut être relancé sans créer de doublons.
// Usage : node scripts/seed.mjs
import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { loadEnv, root } from "./lib/env.mjs";

const env = loadEnv();
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const must = (label, { error, data }) => {
  if (error) throw new Error(`${label} : ${error.message}`);
  return data;
};

// ─── Pays ───
const countries = JSON.parse(await readFile(join(root, "src", "data", "countries.json"), "utf8"));
const values = countries.map((c) => `wd:${c.qid}`).join(" ");
const res = await fetch("https://query.wikidata.org/sparql", {
  method: "POST",
  headers: { "User-Agent": "Worldly/0.1 (educational app)", Accept: "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded" },
  body:
    "query=" +
    encodeURIComponent(`SELECT ?c ?en ?mul ?es ?pt ?ar WHERE { VALUES ?c { ${values} }
      OPTIONAL { ?c rdfs:label ?en FILTER(LANG(?en) = "en") } OPTIONAL { ?c rdfs:label ?mul FILTER(LANG(?mul) = "mul") }
      OPTIONAL { ?c rdfs:label ?es FILTER(LANG(?es) = "es") } OPTIONAL { ?c rdfs:label ?pt FILTER(LANG(?pt) = "pt") }
      OPTIONAL { ?c rdfs:label ?ar FILTER(LANG(?ar) = "ar") } }`),
});
if (!res.ok) throw new Error(`Wikidata a répondu ${res.status}`);
const labels = (await res.json()).results.bindings;
const english = new Map(labels.map((b) => [b.c.value.split("/").pop(), b.en?.value ?? b.mul?.value]));
// Noms dans les autres langues des sources (détection des pays dans les articles en espagnol, portugais, arabe)
const otherNames = new Map(labels.map((b) => [b.c.value.split("/").pop(), Object.fromEntries(["es", "pt", "ar"].filter((l) => b[l]).map((l) => [l, b[l].value]))]));
const NOT_UN_MEMBER = new Set(["VA", "PS"]); // États observateurs

must(
  "pays",
  await db.from("countries").upsert(
    countries.map((c) => ({
      iso2: c.iso,
      qid: c.qid,
      region: c.region,
      name_fr: c.name,
      name_en: english.get(c.qid) ?? c.name,
      capitals: c.capitals,
      names: otherNames.get(c.qid) ?? {},
      is_un_member: !NOT_UN_MEMBER.has(c.iso),
    })),
    { onConflict: "iso2" },
  ),
);
console.log(`✓ ${countries.length} pays enregistrés`);

// ─── Registre des sources ───
const { outlets } = JSON.parse(await readFile(join(root, "src", "data", "sources-registry.json"), "utf8"));
let feedCount = 0;
for (const o of outlets) {
  const [row] = must(
    o.name,
    await db
      .from("outlets")
      .upsert(
        {
          name: o.name,
          homepage: o.homepage,
          country: o.country,
          region: o.region,
          languages: o.languages,
          type: o.type,
          owner_group: o.owner_group,
          state_controlled_by: o.state_controlled_by ?? null,
          reliability: "unrated",
          reliability_notes: ["Évaluation documentée à faire (SOURCES.md §9).", o.notes].filter(Boolean).join(" "),
          terms_summary: "Conditions d'utilisation du flux à vérifier (SOURCES.md §15). Usage limité à titre, court extrait et lien.",
          usable_as_independent: o.type !== "state_media",
        },
        { onConflict: "homepage" },
      )
      .select("id"),
  );
  for (const f of o.feeds) {
    must(
      f.url,
      await db.from("feeds").upsert(
        { outlet_id: row.id, url: f.url, method: "rss", lang: f.lang, section: f.section ?? null, active: f.active ?? true },
        { onConflict: "url", ignoreDuplicates: false },
      ),
    );
    feedCount++;
  }
}
console.log(`✓ ${outlets.length} sources et ${feedCount} flux enregistrés`);

const { count } = await db.from("feeds").select("id", { count: "exact", head: true }).eq("active", true);
console.log(`  dont ${count} flux actifs`);
