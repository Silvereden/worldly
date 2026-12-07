import { Box, ExtLink, Section, SourceNote } from "@/components/Page";
import { asLocale, type Locale } from "@/i18n/config";
import { getT, type T } from "@/i18n/t";
import { countryByIso, countryName, flagUrl } from "@/lib/countries";
import { formatDate } from "@/lib/date";
import { getKnowledge, type HistEvent } from "@/server/data/knowledge";
import { entityInfo, getCountryFactsIn, type EntityInfo } from "@/server/data/wikidata";

// Les données précalculées sont tirées de Wikipédia en français. Dans une autre langue, on remplace
// libellés, descriptions et liens par ceux de Wikidata dans cette langue, et on garde le français à défaut.
const wikiUrl = (lang: string, title: string) => `https://${lang}.wikipedia.org/wiki/` + encodeURIComponent(title.replace(/ /g, "_"));
type Info = Record<string, EntityInfo>;

function localize(lang: Locale, info: Info, qid: string, frTitle: string | null) {
  const i = info[qid];
  if (lang !== "fr" && i?.wiki) return { label: i.label ?? i.wiki, url: wikiUrl(lang, i.wiki) };
  return { label: (lang !== "fr" && i?.label) || frTitle || qid, url: frTitle ? wikiUrl("fr", frTitle) : null };
}

const yr = (t: T, y: number | null) => (y === null ? "?" : y < 0 ? t("{n} av. J.-C.", { n: -y }) : String(y));
const Pending = ({ t }: { t: T }) => (
  <Box className="text-sm text-muted">{t("Les données de ce pays sont en cours de préparation (calcul pays par pays depuis Wikipédia et Wikidata).")}</Box>
);

/** Comment fonctionne le pouvoir : parlement, chambres, titres des dirigeants. */
export async function HowPowerWorks({ iso, lang: rawLang }: { iso: string; lang: string }) {
  const lang = asLocale(rawLang);
  const t = getT(lang);
  const k = await getKnowledge(iso);
  if (!k) return <Pending t={t} />;
  const p = k.politics;
  if (!p.legislatures.length && !p.headOfStateTitle && !p.headOfGovernmentTitle) return <Box className="text-sm text-muted">{t("Organisation politique non renseignée dans Wikidata.")}</Box>;

  let info: Info = {};
  let titles = { headOfState: p.headOfStateTitle, headOfGovernment: p.headOfGovernmentTitle };
  if (lang !== "fr") {
    const qid = countryByIso(iso)?.qid;
    const [i, facts] = await Promise.all([
      entityInfo(p.legislatures.flatMap((l) => [l.qid, ...l.chambers.map((c) => c.qid)]), lang).catch(() => ({})),
      qid ? getCountryFactsIn(qid, lang).catch(() => null) : null,
    ]);
    info = i;
    // Pas de titre dans la langue : on préfère ne rien afficher plutôt que le titre français
    titles = { headOfState: facts?.headOfState ?? null, headOfGovernment: facts?.headOfGovernment ?? null };
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {titles.headOfState && (
          <Box>
            <p className="text-xs text-muted">{t("Chef de l'État")}</p>
            <p className="mt-1 font-semibold first-letter:uppercase">{titles.headOfState}</p>
          </Box>
        )}
        {titles.headOfGovernment && (
          <Box>
            <p className="text-xs text-muted">{t("Chef du gouvernement")}</p>
            <p className="mt-1 font-semibold first-letter:uppercase">{titles.headOfGovernment}</p>
          </Box>
        )}
      </div>
      {p.legislatures.map((l) => {
        const leg = localize(lang, info, l.qid, l.wiki);
        return (
          <Box key={l.qid} className="mt-3">
            <p className="text-xs text-muted">{t("Qui vote les lois ?")}</p>
            <p className="mt-1 font-semibold">{leg.url ? <ExtLink href={leg.url}>{lang === "fr" ? l.name : leg.label}</ExtLink> : lang === "fr" ? l.name : leg.label}</p>
            {l.chambers.length > 1 ? (
              <>
                <p className="mt-2 text-sm">{t("Un parlement à {n} chambres (bicaméral) : une loi est en principe examinée par chacune d'elles.", { n: l.chambers.length })}</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {l.chambers.map((c) => {
                    const ch = localize(lang, info, c.qid, c.wiki);
                    const label = lang === "fr" ? c.name : ch.label;
                    return (
                      <li key={c.qid} className="rounded-full border border-line px-3 py-1 text-sm">{ch.url ? <ExtLink href={ch.url}>{label}</ExtLink> : label}</li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-sm">{t("Un parlement à une seule chambre (monocaméral).")}</p>
            )}
          </Box>
        );
      })}
      <SourceNote>{t("Source : Wikidata (organe législatif, chambres, fonctions), données du {date}.", { date: formatDate(k.fetchedAt, lang) })}</SourceNote>
    </>
  );
}

function period(t: T, lang: Locale, y: number | null) {
  if (y === null) return t("Date inconnue");
  if (y < 0) return t("Antiquité (avant J.-C.)");
  const c = Math.floor((y - 1) / 100) + 1;
  if (lang === "fr") return c === 1 ? "Ier siècle" : `${c}e siècle`;
  // Ailleurs, la tranche d'années : lisible dans toutes les langues sans règles d'ordinaux
  return `${(c - 1) * 100 + 1} – ${c * 100}`;
}

/** Guerres, révolutions, traités… et personnages marquants, y compris étrangers. */
export async function HistoryKnowledge({ iso, lang: rawLang }: { iso: string; lang: string }) {
  const lang = asLocale(rawLang);
  const t = getT(lang);
  const k = await getKnowledge(iso);
  if (!k) return <Pending t={t} />;
  const info: Info = lang === "fr" ? {} : await entityInfo([...k.events.map((e) => e.qid), ...k.people.map((p) => p.qid)], lang).catch(() => ({}));
  const groups = new Map<string, HistEvent[]>();
  for (const e of k.events) groups.set(period(t, lang, e.start), [...(groups.get(period(t, lang, e.start)) ?? []), e]);
  const name = countryName(iso, lang);

  return (
    <>
      <Section title={t("Guerres, révolutions et grands événements")}>
        {k.events.length ? (
          <div className="space-y-4">
            {[...groups.entries()].map(([label, evs]) => (
              <div key={label}>
                <p className="mb-2 font-display text-lg font-semibold tabular-nums">{label}</p>
                <ol className="space-y-1.5 border-s-2 border-line ps-4">
                  {evs.map((e) => {
                    const l = localize(lang, info, e.qid, e.title);
                    return (
                      <li key={e.qid}>
                        <span className="me-2 font-semibold tabular-nums">{yr(t, e.start)}{e.end && e.end !== e.start ? `–${yr(t, e.end)}` : ""}</span>
                        {l.url ? <ExtLink href={l.url}>{l.label}</ExtLink> : l.label}
                        {/* Le type (guerre, traité…) n'existe qu'en français dans les données précalculées */}
                        {lang === "fr" ? <span className="text-sm text-muted"> · {e.type}</span> : info[e.qid]?.description && <span className="text-sm text-muted"> · {info[e.qid]?.description}</span>}
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}
          </div>
        ) : (
          <Box className="text-sm text-muted">{t("Aucun événement trouvé dans l'article d'histoire de ce pays.")}</Box>
        )}
      </Section>

      <Section title={t("Personnages qui ont marqué le pays")}>
        {k.people.length ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {k.people.map((p) => {
              const l = localize(lang, info, p.qid, p.title);
              const description = lang === "fr" ? p.description : info[p.qid]?.description;
              return (
                <li key={p.qid}>
                  <a href={l.url ?? "#"} target="_blank" rel="noreferrer" className="flex h-full gap-3 rounded-2xl border border-line bg-surface p-3 transition hover:border-accent">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`${p.image}?width=96`} alt="" loading="lazy" className="size-12 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="size-12 shrink-0 rounded-full bg-surface-2" aria-hidden />
                    )}
                    <span className="min-w-0">
                      <span className="block font-semibold">{l.label}</span>
                      <span className="block text-xs tabular-nums text-muted">{yr(t, p.birth)} – {p.death === null ? (p.birth !== null && p.birth > 1910 ? "" : "?") : yr(t, p.death)}</span>
                      {description && <span className="mt-0.5 block text-sm text-muted first-letter:uppercase">{description}</span>}
                      {p.foreign && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium">
                          {p.nationalities.slice(0, 2).map((n) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={n} src={flagUrl(n)} alt="" className="h-3 w-4 rounded-sm object-cover" />
                          ))}
                          {t("Étranger · lien avec {name}", { name })}
                        </span>
                      )}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <Box className="text-sm text-muted">{t("Aucun personnage trouvé.")}</Box>
        )}
        <SourceNote>
          {t("Sélection automatique : les événements et personnes cités dans l'article d'histoire de Wikipédia en français et dont l'article parle eux-mêmes de {name} (types et dates : Wikidata).", { name })}{" "}
          {k.historyArticle && <ExtLink href={wikiUrl("fr", k.historyArticle)}>« {k.historyArticle} »</ExtLink>}{" "}
          {t("Le rôle de chacun, en bien comme en mal, est détaillé sur sa page Wikipédia ; un résumé équilibré viendra avec le Professeur de Worldly. Données du {date}.", { date: formatDate(k.fetchedAt, lang) })}
        </SourceNote>
      </Section>
    </>
  );
}
