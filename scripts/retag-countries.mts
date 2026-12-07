// Recalcule les pays détectés pour tous les articles collectés (après une amélioration de la détection).
// Usage : node scripts/retag-countries.mts
import { createClient } from "@supabase/supabase-js";
import { buildCountryMatcher } from "../src/server/ingest/normalize.ts";
import { loadEnv } from "./lib/env.mjs";

const env = loadEnv();
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

async function all<T>(table: string, select: string): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(select).order("id", { ascending: true }).range(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...(data as T[]));
    if (data.length < 1000) return out;
  }
}

const { data: countries, error } = await db.from("countries").select("iso2, name_fr, name_en, names, capitals");
if (error) throw new Error(error.message);
const match = buildCountryMatcher(
  countries.map((c) => ({ iso: c.iso2, names: [c.name_fr, c.name_en, ...(c.capitals ?? []), ...Object.values((c.names ?? {}) as Record<string, string>)].filter(Boolean) })),
);

const items = await all<{ id: number; title: string; excerpt: string | null }>("raw_items", "id, title, excerpt");
const links = items.flatMap((i) => match(`${i.title} ${i.excerpt ?? ""}`).map((country) => ({ item_id: i.id, country })));

const del = await db.from("raw_item_countries").delete().gte("item_id", 0);
if (del.error) throw new Error(del.error.message);
for (let k = 0; k < links.length; k += 1000) {
  const { error: e } = await db.from("raw_item_countries").insert(links.slice(k, k + 1000));
  if (e) throw new Error(e.message);
}
const tagged = new Set(links.map((l) => l.item_id)).size;
console.log(`${items.length} articles analysés, ${tagged} avec au moins un pays (${Math.round((tagged / items.length) * 100)} %), ${links.length} liens enregistrés.`);
