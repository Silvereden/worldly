import { Box, ExtLink, Section, SourceNote } from "@/components/Page";
import { countryByIso, flagUrl } from "@/lib/countries";
import { formatDateFr } from "@/lib/date";
import { getKnowledge, type HistEvent } from "@/server/data/knowledge";

const wiki = (title: string) => "https://fr.wikipedia.org/wiki/" + encodeURIComponent(title.replace(/ /g, "_"));
const yr = (y: number | null) => (y === null ? "?" : y < 0 ? `${-y} av. J.-C.` : String(y));
const pending = <Box className="text-sm text-muted">Les données de ce pays sont en cours de préparation (calcul pays par pays depuis Wikipédia et Wikidata).</Box>;

/** Comment fonctionne le pouvoir : parlement, chambres, titres des dirigeants. */
export async function HowPowerWorks({ iso }: { iso: string }) {
  const k = await getKnowledge(iso);
  if (!k) return pending;
  const p = k.politics;
  if (!p.legislatures.length && !p.headOfStateTitle && !p.headOfGovernmentTitle) return <Box className="text-sm text-muted">Organisation politique non renseignée dans Wikidata.</Box>;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {p.headOfStateTitle && (
          <Box>
            <p className="text-xs text-muted">Chef de l&apos;État</p>
            <p className="mt-1 font-semibold first-letter:uppercase">{p.headOfStateTitle}</p>
          </Box>
        )}
        {p.headOfGovernmentTitle && (
          <Box>
            <p className="text-xs text-muted">Chef du gouvernement</p>
            <p className="mt-1 font-semibold first-letter:uppercase">{p.headOfGovernmentTitle}</p>
          </Box>
        )}
      </div>
      {p.legislatures.map((l) => (
        <Box key={l.qid} className="mt-3">
          <p className="text-xs text-muted">Qui vote les lois ?</p>
          <p className="mt-1 font-semibold">{l.wiki ? <ExtLink href={wiki(l.wiki)}>{l.name}</ExtLink> : l.name}</p>
          {l.chambers.length > 1 ? (
            <>
              <p className="mt-2 text-sm">
                Un parlement à <strong>{l.chambers.length} chambres</strong> (bicaméral) : une loi est en principe examinée par chacune d&apos;elles.
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {l.chambers.map((c) => (
                  <li key={c.qid} className="rounded-full border border-line px-3 py-1 text-sm">{c.wiki ? <ExtLink href={wiki(c.wiki)}>{c.name}</ExtLink> : c.name}</li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-sm">Un parlement à une seule chambre (monocaméral).</p>
          )}
        </Box>
      ))}
      <SourceNote>Source : Wikidata (organe législatif, chambres, fonctions), données du {formatDateFr(k.fetchedAt)}.</SourceNote>
    </>
  );
}

function century(y: number | null) {
  if (y === null) return "Date inconnue";
  if (y < 0) return "Antiquité (avant J.-C.)";
  const c = Math.floor((y - 1) / 100) + 1;
  return c === 1 ? "Ier siècle" : `${c}e siècle`;
}

/** Guerres, révolutions, traités… et personnages marquants, y compris étrangers. */
export async function HistoryKnowledge({ iso, lang }: { iso: string; lang: string }) {
  const k = await getKnowledge(iso);
  if (!k) return pending;
  const groups = new Map<string, HistEvent[]>();
  for (const e of k.events) groups.set(century(e.start), [...(groups.get(century(e.start)) ?? []), e]);
  const name = countryByIso(iso)?.name ?? iso;

  return (
    <>
      <Section title="Guerres, révolutions et grands événements">
        {k.events.length ? (
          <div className="space-y-4">
            {[...groups.entries()].map(([label, evs]) => (
              <div key={label}>
                <p className="mb-2 font-display text-lg font-semibold">{label}</p>
                <ol className="space-y-1.5 border-s-2 border-line ps-4">
                  {evs.map((e) => (
                    <li key={e.qid}>
                      <span className="me-2 font-semibold tabular-nums">{yr(e.start)}{e.end && e.end !== e.start ? `–${yr(e.end)}` : ""}</span>
                      <ExtLink href={wiki(e.title)}>{e.title}</ExtLink>
                      <span className="text-sm text-muted"> · {e.type}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        ) : (
          <Box className="text-sm text-muted">Aucun événement trouvé dans l&apos;article d&apos;histoire de ce pays.</Box>
        )}
      </Section>

      <Section title="Personnages qui ont marqué le pays">
        {k.people.length ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {k.people.map((p) => (
              <li key={p.qid}>
                <a href={wiki(p.title)} target="_blank" rel="noreferrer" className="flex h-full gap-3 rounded-2xl border border-line bg-surface p-3 transition hover:border-accent">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`${p.image}?width=96`} alt="" loading="lazy" className="size-12 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="size-12 shrink-0 rounded-full bg-surface-2" aria-hidden />
                  )}
                  <span className="min-w-0">
                    <span className="block font-semibold">{p.title}</span>
                    <span className="block text-xs tabular-nums text-muted">{yr(p.birth)} – {p.death === null ? (p.birth !== null && p.birth > 1910 ? "" : "?") : yr(p.death)}</span>
                    {p.description && <span className="mt-0.5 block text-sm text-muted first-letter:uppercase">{p.description}</span>}
                    {p.foreign && (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium">
                        {p.nationalities.slice(0, 2).map((n) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={n} src={flagUrl(n)} alt="" className="h-3 w-4 rounded-sm object-cover" />
                        ))}
                        Étranger · lien avec {name}
                      </span>
                    )}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <Box className="text-sm text-muted">Aucun personnage trouvé.</Box>
        )}
        <SourceNote>
          Sélection automatique : les événements et personnes cités dans l&apos;article{" "}
          {k.historyArticle ? <ExtLink href={wiki(k.historyArticle)}>« {k.historyArticle} »</ExtLink> : "d'histoire"} de Wikipédia et dont l&apos;article parle eux-mêmes de {name} (types et dates : Wikidata). Le rôle de chacun, en bien comme en mal, est détaillé sur sa page Wikipédia ; un résumé équilibré viendra avec le Professeur de Worldly. Données du {formatDateFr(k.fetchedAt)}.
        </SourceNote>
        <p className="sr-only">{lang}</p>
      </Section>
    </>
  );
}
