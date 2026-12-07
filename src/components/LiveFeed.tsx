"use client";
import { useCallback, useEffect, useState } from "react";

type Item = { id: number; title: string; url: string; lang: string | null; publishedAt: string | null; outlet: string; outletType: string; region: string | null; countries: string[] };
type Data = { items: Item[]; lastIngest: string | null; refreshing: boolean };

const ago = (iso: string | null, now: number) => {
  if (!iso) return "";
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`;
};
const LANG: Record<string, string> = { fr: "français", en: "anglais", es: "espagnol", pt: "portugais", ar: "arabe" };

/** Fil en direct : se met à jour tout seul chaque minute. */
export function LiveFeed({ regions }: { regions: { code: string; name: string }[] }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [region, setRegion] = useState<string | null>(null);
  const [now, setNow] = useState(0); // fixé au premier chargement côté navigateur (pas de Date.now() au prérendu)

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/live", { cache: "no-store" });
      if (!r.ok) throw new Error();
      setData(await r.json());
      setError(false);
    } catch {
      setError(true);
    }
    setNow(Date.now());
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(load, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [load]);

  const items = (data?.items ?? []).filter((i) => !region || i.region === region);
  const regionName = (c: string | null) => regions.find((r) => r.code === c)?.name ?? "International";

  return (
    <div>
      <div className="rounded-2xl border border-[#e8c98a] bg-[#fbf0d9] p-4 text-sm text-[#6b4e00]" role="note">
        <strong>Non vérifié.</strong> Ce sont les titres publiés à l&apos;instant par les médias suivis par Worldly, tels quels. Ils n&apos;ont pas encore été vérifiés ni recoupés : ouvrez la source, et comparez avec d&apos;autres médias.
      </div>

      <p className="mt-4 text-sm text-muted" aria-live="polite">
        {data ? <>Dernier article reçu : {ago(data.lastIngest, now) || "jamais"}{data.refreshing && " · mise à jour en cours"} · actualisation automatique chaque minute</> : error ? "Le fil est indisponible pour le moment." : "Chargement…"}
      </p>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filtrer par région d'origine du média">
        <button type="button" aria-pressed={region === null} onClick={() => setRegion(null)} className={`min-h-9 rounded-full border px-3 text-sm font-medium ${region === null ? "border-ink bg-ink text-bg" : "border-line bg-surface"}`}>
          Toutes
        </button>
        {regions.map((r) => (
          <button key={r.code} type="button" aria-pressed={region === r.code} onClick={() => setRegion(region === r.code ? null : r.code)} className={`min-h-9 rounded-full border px-3 text-sm font-medium ${region === r.code ? "border-ink bg-ink text-bg" : "border-line bg-surface"}`}>
            {r.name}
          </button>
        ))}
      </div>

      <ul className="mt-4 divide-y divide-line rounded-3xl border border-line bg-surface">
        {items.map((i) => (
          <li key={i.id}>
            <a href={i.url} target="_blank" rel="noreferrer" className="block px-5 py-3.5 hover:bg-surface-2">
              <span className="block text-xs text-muted">
                <span className="tabular-nums">{ago(i.publishedAt, now)}</span> · <strong className="text-ink">{i.outlet}</strong> · {regionName(i.region)}
                {i.outletType === "state_media" && <span className="ms-1 rounded bg-surface-2 px-1.5 py-0.5">média d&apos;État</span>}
                {i.lang && i.lang !== "fr" && <> · en {LANG[i.lang] ?? i.lang}</>}
              </span>
              <span className="mt-1 block font-medium leading-snug" dir="auto" lang={i.lang ?? undefined}>{i.title}</span>
            </a>
          </li>
        ))}
        {data && !items.length && <li className="px-5 py-4 text-sm text-muted">Aucun article récent pour ce filtre.</li>}
      </ul>
    </div>
  );
}
