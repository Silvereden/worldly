import "server-only";
import { adminDb } from "../db";
import { USER_AGENT } from "../data/http";
import { buildCountryMatcher, canonicalUrl, detectWire, shortExcerpt, stripHtml, titleShingles, urlHash } from "./normalize";
import { parseFeed } from "./parse";

type Feed = { id: number; outlet_id: number; url: string; lang: string; etag: string | null; last_modified: string | null; consecutive_failures: number };
type FeedResult = { feedId: number; status: "ok" | "not_modified" | "error"; fetched: number; inserted: number; error?: string };

const MAX_AGE_DAYS = 7; // on ignore les articles plus anciens (flux qui renvoient des archives)
const DISABLE_AFTER = 10; // échecs consécutifs avant désactivation automatique
const CONCURRENCY = 6;

/** Collecte de tous les flux actifs (ARCHITECTURE §5.1, étapes ① et ②). */
export async function runIngest() {
  const db = adminDb();
  const started = new Date().toISOString();
  const { data: run } = await db.from("job_runs").insert({ job: "ingest", started_at: started }).select("id").single();

  try {
    const [{ data: feeds, error: fe }, { data: countries, error: ce }] = await Promise.all([
      db.from("feeds").select("id, outlet_id, url, lang, etag, last_modified, consecutive_failures").eq("active", true),
      db.from("countries").select("iso2, name_fr, name_en, names, capitals"),
    ]);
    if (fe || ce) throw new Error((fe ?? ce)!.message);

    const matchCountries = buildCountryMatcher(
      (countries ?? []).map((c) => ({
        iso: c.iso2,
        names: [c.name_fr, c.name_en, ...(c.capitals ?? []), ...Object.values((c.names ?? {}) as Record<string, string>)].filter(Boolean),
      })),
    );

    const results: FeedResult[] = [];
    const queue = [...((feeds ?? []) as Feed[])];
    await Promise.all(
      Array.from({ length: CONCURRENCY }, async () => {
        for (let f = queue.shift(); f; f = queue.shift()) results.push(await ingestFeed(f, matchCountries));
      }),
    );

    const stats = {
      feeds: results.length,
      ok: results.filter((r) => r.status === "ok").length,
      notModified: results.filter((r) => r.status === "not_modified").length,
      errors: results.filter((r) => r.status === "error").map((r) => ({ feed: r.feedId, error: r.error })),
      fetched: results.reduce((s, r) => s + r.fetched, 0),
      inserted: results.reduce((s, r) => s + r.inserted, 0),
    };
    if (run) await db.from("job_runs").update({ finished_at: new Date().toISOString(), ok: true, stats }).eq("id", run.id);
    return stats;
  } catch (e) {
    if (run) await db.from("job_runs").update({ finished_at: new Date().toISOString(), ok: false, error: String(e) }).eq("id", run.id);
    throw e;
  }
}

async function ingestFeed(feed: Feed, matchCountries: (t: string) => string[]): Promise<FeedResult> {
  const db = adminDb();
  const now = new Date().toISOString();
  try {
    const res = await fetch(feed.url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        ...(feed.etag ? { "If-None-Match": feed.etag } : {}),
        ...(feed.last_modified ? { "If-Modified-Since": feed.last_modified } : {}),
      },
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
    if (res.status === 304) {
      await db.from("feeds").update({ last_fetched_at: now, last_ok_at: now, consecutive_failures: 0, last_error: null }).eq("id", feed.id);
      return { feedId: feed.id, status: "not_modified", fetched: 0, inserted: 0 };
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const minDate = Date.now() - MAX_AGE_DAYS * 86_400_000;
    const items = parseFeed(await res.text())
      .filter((i) => i.title && /^https?:\/\//.test(i.url))
      .filter((i) => !i.publishedAt || new Date(i.publishedAt).getTime() >= minDate);

    const rows = items.map((i) => {
      const title = stripHtml(i.title).slice(0, 500);
      const excerpt = shortExcerpt(i.summary);
      const all = `${title} ${excerpt ?? ""}`;
      return {
        row: {
          feed_id: feed.id,
          outlet_id: feed.outlet_id,
          url: canonicalUrl(i.url),
          url_hash: urlHash(i.url),
          title,
          excerpt,
          lang: feed.lang,
          published_at: i.publishedAt,
          wire_agency: detectWire(all),
          title_shingles: titleShingles(title),
        },
        countries: matchCountries(all),
      };
    });

    // Un même article peut apparaître deux fois dans un flux : on dédoublonne avant l'envoi.
    const unique = [...new Map(rows.map((r) => [r.row.url_hash, r])).values()];
    let inserted = 0;
    if (unique.length) {
      const { data, error } = await db
        .from("raw_items")
        .upsert(unique.map((r) => r.row), { onConflict: "url_hash", ignoreDuplicates: true })
        .select("id, url_hash");
      if (error) throw new Error(error.message);
      inserted = data?.length ?? 0;
      const byHash = new Map(unique.map((r) => [r.row.url_hash, r.countries]));
      const links = (data ?? []).flatMap((d) => (byHash.get(d.url_hash) ?? []).map((country) => ({ item_id: d.id, country })));
      if (links.length) {
        const { error: le } = await db.from("raw_item_countries").insert(links);
        if (le) throw new Error(le.message);
      }
    }

    await db
      .from("feeds")
      .update({ last_fetched_at: now, last_ok_at: now, consecutive_failures: 0, last_error: null, etag: res.headers.get("etag"), last_modified: res.headers.get("last-modified") })
      .eq("id", feed.id);
    return { feedId: feed.id, status: "ok", fetched: items.length, inserted };
  } catch (e) {
    const failures = feed.consecutive_failures + 1;
    const message = e instanceof Error ? e.message : String(e);
    await db
      .from("feeds")
      .update({ last_fetched_at: now, consecutive_failures: failures, last_error: message.slice(0, 500), ...(failures >= DISABLE_AFTER ? { active: false } : {}) })
      .eq("id", feed.id);
    return { feedId: feed.id, status: "error", fetched: 0, inserted: 0, error: message };
  }
}
