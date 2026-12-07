"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";

type C = { iso: string; name: string; alias?: string; region: string; capital: string };

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Recherche et parcours des pays, par région (les 13 régions de Worldly). */
export function CountryBrowser({ lang, countries, regions }: { lang: string; countries: C[]; regions: { code: string; name: string }[] }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return countries.filter((c) => (!region || c.region === region) && (!q || normalize(c.name).includes(q) || normalize(c.alias ?? "").includes(q) || normalize(c.capital).includes(q)));
  }, [countries, query, region]);

  return (
    <div>
      <label className="sr-only" htmlFor="country-search">{t("Rechercher un pays ou une capitale")}</label>
      <input
        id="country-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={"🔍 " + t("Un pays, une capitale…")}
        className="h-12 w-full rounded-2xl border border-line bg-surface px-4 outline-none focus:border-accent"
      />
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t("Filtrer par région")}>
        <button type="button" aria-pressed={region === null} onClick={() => setRegion(null)} className={`min-h-9 rounded-full border px-3 text-sm font-medium ${region === null ? "border-ink bg-ink text-bg" : "border-line bg-surface"}`}>
          {t("Toutes")}
        </button>
        {regions.map((r) => (
          <button key={r.code} type="button" aria-pressed={region === r.code} onClick={() => setRegion(region === r.code ? null : r.code)} className={`min-h-9 rounded-full border px-3 text-sm font-medium ${region === r.code ? "border-ink bg-ink text-bg" : "border-line bg-surface"}`}>
            {r.name}
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted" aria-live="polite">
        {t("{n} pays", { n: filtered.length })}
      </p>
      <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {filtered.map((c) => (
          <li key={c.iso}>
            <Link href={`/${lang}/pays/${c.iso.toLowerCase()}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition hover:border-accent">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/flags/${c.iso.toLowerCase()}.svg`} alt="" loading="lazy" className="h-8 w-11 rounded border border-line object-cover" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{c.name}</span>
                <span className="block truncate text-sm text-muted">{c.capital}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
