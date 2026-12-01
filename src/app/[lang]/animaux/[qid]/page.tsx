import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Box, ExtLink, Page, Section, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { countryByIso, flagUrl } from "@/lib/countries";
import { formatNumberFr } from "@/lib/date";
import { getAnimal, getArticleSections, getObservedCountries } from "@/server/data/animals";
import { WIKI_LICENSE, getImageCredit, getWikiSummary } from "@/server/data/wikimedia";

export async function generateMetadata({ params }: PageProps<"/[lang]/animaux/[qid]">): Promise<Metadata> {
  const { qid } = await params;
  const a = /^q\d+$/i.test(qid) ? await getAnimal(qid.toUpperCase()).catch(() => null) : null;
  return { title: a ? a.name.charAt(0).toUpperCase() + a.name.slice(1) : "Animal" };
}

export default function AnimalPage({ params }: PageProps<"/[lang]/animaux/[qid]">) {
  return (
    <Suspense fallback={<Page title="…"><Skeleton lines={4} /></Page>}>
      <AnimalBody params={params} />
    </Suspense>
  );
}

// Couleur du statut UICN, d'après son libellé (jamais seule : le libellé est toujours affiché)
function iucnTone(label: string) {
  if (/éteint/i.test(label)) return "bg-[#1d1b19] text-white";
  if (/critique|en danger/i.test(label)) return "bg-bad-bg text-bad";
  if (/vulnérable|quasi/i.test(label)) return "bg-[#fbf0d9] text-[#a86d00]";
  if (/préoccupation mineure/i.test(label)) return "bg-good-bg text-good";
  return "bg-surface-2 text-muted";
}

async function AnimalBody({ params }: { params: PageProps<"/[lang]/animaux/[qid]">["params"] }) {
  const { lang, qid } = await params;
  if (!/^q\d+$/i.test(qid)) notFound();
  const animal = await getAnimal(qid.toUpperCase()).catch(() => null);
  if (!animal) notFound();
  const [summary, credit] = await Promise.all([
    animal.wikiTitle ? getWikiSummary(animal.wikiTitle) : null,
    animal.image ? getImageCredit(animal.image) : null,
  ]);
  const title = animal.name.charAt(0).toUpperCase() + animal.name.slice(1);

  return (
    <Page back={{ href: `/${lang}/animaux`, label: "Animaux" }} title={title} subtitle={<span className="italic">{animal.scientific}</span>}>
      {animal.image && (
        <figure className="mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${animal.image}?width=800`} alt={`Photo : ${animal.name}`} className="max-h-96 w-full rounded-3xl border border-line object-cover" />
          <figcaption className="mt-2 text-xs text-muted">
            {credit ? (
              <>Photo : {credit.author ?? "auteur non indiqué"} · {credit.licenseUrl ? <ExtLink href={credit.licenseUrl}>{credit.license}</ExtLink> : credit.license} · <ExtLink href={credit.pageUrl}>Wikimedia Commons</ExtLink></>
            ) : (
              <ExtLink href={animal.image}>Photo : Wikimedia Commons</ExtLink>
            )}
          </figcaption>
        </figure>
      )}

      <Section title="Carte d'identité">
        <div className="grid gap-3 sm:grid-cols-2">
          <Box>
            <p className="text-xs text-muted">Statut de conservation (UICN)</p>
            {animal.iucn ? (
              <p className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-bold ${iucnTone(animal.iucn)}`}>{animal.iucn}</p>
            ) : (
              <p className="mt-1 text-muted">Non évalué ou non renseigné</p>
            )}
            <p className="mt-2 text-[11px] text-muted">
              Source : <ExtLink href={`https://www.wikidata.org/wiki/${animal.qid}`}>Wikidata</ExtLink>, d&apos;après la Liste rouge de l&apos;UICN
            </p>
          </Box>
          <Box>
            <p className="text-xs text-muted">Classification</p>
            <dl className="mt-1 space-y-0.5 text-sm">
              {animal.classification.map((c) => (
                <div key={c.rank} className="flex justify-between gap-2">
                  <dt className="text-muted">{c.rank}</dt>
                  <dd className="text-end">
                    <span className="italic">{c.name}</span>
                    {c.fr && <span className="text-muted"> · {c.fr}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-[11px] text-muted">
              Source : <ExtLink href={`https://www.gbif.org/species/${animal.gbifKey}`}>GBIF</ExtLink>
            </p>
          </Box>
        </div>
      </Section>

      {summary && (
        <Section title="En bref">
          <Box>
            <p className="leading-relaxed">{summary.extract}</p>
          </Box>
        </Section>
      )}

      {animal.wikiTitle && (
        <Suspense fallback={<Skeleton lines={2} />}>
          <Details title={animal.wikiTitle} />
        </Suspense>
      )}

      {animal.gbifKey && (
        <Section title="Où l'observe-t-on ?">
          <Suspense fallback={<Skeleton lines={1} />}>
            <Observed lang={lang} gbifKey={animal.gbifKey} />
          </Suspense>
        </Section>
      )}
    </Page>
  );
}

async function Details({ title }: { title: string }) {
  let sections;
  try {
    sections = await getArticleSections(title);
  } catch {
    return <Unavailable what="Informations détaillées" />;
  }
  if (!sections.length) return null;
  const url = "https://fr.wikipedia.org/wiki/" + encodeURIComponent(title.replace(/ /g, "_"));
  return (
    <Section title="En détail">
      <div className="space-y-2">
        {sections.map((s, i) => (
          <details key={s.anchor} className="group rounded-3xl border border-line bg-surface" open={i === 0}>
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 py-3 font-semibold">
              {s.title}
              <span className="text-muted transition group-open:rotate-90" aria-hidden>›</span>
            </summary>
            <div className="border-t border-line px-5 py-4">
              {(s.text.length > 1800 ? s.text.slice(0, s.text.lastIndexOf(" ", 1800)) + "…" : s.text).split("\n").map((para, k) => (
                <p key={k} className="mb-2 leading-relaxed last:mb-0">{para}</p>
              ))}
              <a href={`${url}#${encodeURIComponent(s.anchor)}`} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-accent underline">
                Lire toute la partie sur Wikipédia
              </a>
            </div>
          </details>
        ))}
      </div>
      <SourceNote>
        Texte de l&apos;article « {title} » de Wikipédia, découpé par parties · <ExtLink href={WIKI_LICENSE.url}>{WIKI_LICENSE.name}</ExtLink>
      </SourceNote>
    </Section>
  );
}

async function Observed({ lang, gbifKey }: { lang: string; gbifKey: string }) {
  let rows;
  try {
    rows = await getObservedCountries(gbifKey);
  } catch {
    return <Unavailable what="Observations" />;
  }
  const known = rows.map((r) => ({ ...r, country: countryByIso(r.iso) })).filter((r) => r.country);
  if (!known.length) return <Box className="text-sm text-muted">Aucune observation recensée par GBIF.</Box>;
  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {known.slice(0, 30).map((r) => (
          <li key={r.iso}>
            <Link href={`/${lang}/pays/${r.iso.toLowerCase()}`} className="flex items-center gap-2 rounded-xl border border-line bg-surface p-2 text-sm hover:border-accent">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={flagUrl(r.iso)} alt="" loading="lazy" className="h-4 w-6 rounded-sm border border-line object-cover" />
              <span className="min-w-0 flex-1 truncate">{r.country!.name}</span>
              <span className="tabular-nums text-muted">{formatNumberFr(r.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <SourceNote>
        Nombre d&apos;observations par pays ({known.length} pays) recensées par <ExtLink href={`https://www.gbif.org/species/${gbifKey}`}>GBIF</ExtLink>. Attention : une observation ne prouve pas que l&apos;espèce vit naturellement dans le pays (animaux de zoo ou de compagnie, espèces introduites).
      </SourceNote>
    </>
  );
}
