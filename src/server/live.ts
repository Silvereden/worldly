import "server-only";
import { adminDb } from "./db";

// Fil « En direct » : derniers articles collectés depuis les flux des médias du registre.
// Ce sont des titres bruts, NON VÉRIFIÉS par Worldly : la page le dit clairement.
export type LiveItem = {
  id: number;
  title: string;
  url: string;
  lang: string | null;
  publishedAt: string | null;
  outlet: string;
  outletType: string;
  region: string | null;
  countries: string[];
};

export async function getLive(limit = 80): Promise<{ items: LiveItem[]; lastIngest: string | null }> {
  const db = adminDb();
  const since = new Date(Date.now() - 48 * 3600_000).toISOString();
  const [{ data, error }, { data: runs }] = await Promise.all([
    db
      .from("raw_items")
      .select("id, title, url, lang, published_at, outlets(name, type, region), raw_item_countries(country)")
      .gte("published_at", since)
      .lte("published_at", new Date(Date.now() + 10 * 60_000).toISOString()) // ignore les dates dans le futur (flux mal datés)
      .order("published_at", { ascending: false })
      .limit(limit),
    // Heure du dernier article reçu : plus fidèle que la fin de collecte, qui n'est écrite qu'à la toute fin
    db.from("raw_items").select("fetched_at").order("fetched_at", { ascending: false }).limit(1),
  ]);
  if (error) throw new Error(error.message);
  const items = (data ?? []).map((r) => {
    const o = (Array.isArray(r.outlets) ? r.outlets[0] : r.outlets) as { name: string; type: string; region: string | null } | null;
    return {
      id: r.id,
      title: r.title,
      url: r.url,
      lang: r.lang,
      publishedAt: r.published_at,
      outlet: o?.name ?? "?",
      outletType: o?.type ?? "",
      region: o?.region ?? null,
      countries: ((r.raw_item_countries ?? []) as { country: string }[]).map((c) => c.country),
    };
  });
  return { items, lastIngest: runs?.[0]?.fetched_at ?? null };
}

/** Une collecte est-elle due ? (dernière réussite il y a plus de 10 min, et aucune en cours depuis moins de 5 min) */
export async function ingestDue(): Promise<boolean> {
  const db = adminDb();
  const { data } = await db.from("job_runs").select("started_at, finished_at, ok").eq("job", "ingest").order("started_at", { ascending: false }).limit(1);
  const last = data?.[0];
  if (!last) return true;
  if (!last.finished_at) return Date.now() - new Date(last.started_at).getTime() > 5 * 60_000;
  return Date.now() - new Date(last.finished_at).getTime() > 10 * 60_000;
}
