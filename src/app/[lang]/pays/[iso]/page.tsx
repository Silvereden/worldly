import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { FavoriteButton } from "@/components/FavoriteButton";
import { CountryHistorySection, PastLeaders } from "@/components/CountryHistory";
import { HistoryKnowledge, HowPowerWorks } from "@/components/CountryKnowledge";
import { LeaderCard } from "@/components/LeaderCard";
import { Box, ExtLink, Page, Section, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { fr } from "@/i18n/fr";
import { countryByIso, flagUrl } from "@/lib/countries";
import { institutionsOf } from "@/lib/institutions";
import { formatBigFr, formatDateFr, formatNumberFr } from "@/lib/date";
import { getCountryDetails, getLeaders } from "@/server/data/wikidata";
import { WIKI_LICENSE, getWikiSummary } from "@/server/data/wikimedia";
import { INDICATORS, getIndicators, type IndicatorKey } from "@/server/data/worldbank";

export async function generateMetadata({ params }: PageProps<"/[lang]/pays/[iso]">): Promise<Metadata> {
  const { iso } = await params;
  return { title: countryByIso(iso)?.name ?? "Pays" };
}

// Pages générées à la première visite puis mises en cache (pas de prérendu des 194 pays à la compilation,
// pour ne pas dépendre du réseau pendant le build).
export default function CountryPage({ params }: PageProps<"/[lang]/pays/[iso]">) {
  return (
    <Suspense fallback={<Page title="…"><Skeleton lines={4} /></Page>}>
      <CountryPageBody params={params} />
    </Suspense>
  );
}

async function CountryPageBody({ params }: { params: PageProps<"/[lang]/pays/[iso]">["params"] }) {
  const { lang, iso } = await params;
  const country = countryByIso(iso);
  if (!country) notFound();

  return (
    <Page
      back={{ href: `/${lang}/explorer`, label: "Explorer" }}
      kicker={`${fr.regions[country.region]} · ${country.continent}`}
      title={
        <span className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={flagUrl(country.iso)} alt={`Drapeau : ${country.name}`} className="h-12 w-16 rounded-md border border-line object-cover" />
          {country.name}
        </span>
      }
    >
      <div className="-mt-2 mb-6">
        <FavoriteButton type="country" id={country.iso} label={country.name} href={`/${lang}/pays/${country.iso.toLowerCase()}`} />
      </div>
      <Suspense fallback={<Skeleton lines={4} />}>
        <CountryContent lang={lang} iso={country.iso} />
      </Suspense>
    </Page>
  );
}

function Fact({ label, value, source }: { label: string; value?: string; source: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-semibold">{value ?? <span className="font-normal text-muted">Non disponible</span>}</p>
      <p className="mt-1 text-[11px] text-muted">{source}</p>
    </div>
  );
}

async function CountryContent({ lang, iso }: { lang: string; iso: string }) {
  const country = countryByIso(iso)!;
  const [details, indicators, leaders] = await Promise.allSettled([getCountryDetails(), getIndicators(), getLeaders()]);
  const d = details.status === "fulfilled" ? details.value.data[iso] : undefined;
  const snapshotDate = details.status === "fulfilled" && details.value.fromSnapshot ? details.value.fetchedAt : null;
  const ind = indicators.status === "fulfilled" ? indicators.value : undefined;
  const summary = d?.wikiTitle ? await getWikiSummary(d.wikiTitle) : null;
  const wikidataUrl = `https://www.wikidata.org/wiki/${country.qid}`;
  const wd = <ExtLink href={wikidataUrl}>Wikidata</ExtLink>;

  const wb = (key: IndicatorKey, format: (n: number) => string) => {
    const v = ind?.[key][iso];
    return (
      <Fact
        label={INDICATORS[key].label}
        value={v ? format(v.value) : undefined}
        source={v ? <><ExtLink href={v.url}>Banque mondiale</ExtLink>, {v.year}</> : "Banque mondiale"}
      />
    );
  };

  return (
    <>
      <Section title="Repères">
        <div className="grid grid-cols-2 gap-3">
          <Fact label={country.capitals.length > 1 ? "Capitales" : "Capitale"} value={(country.capitals.join(", ") || "") + (country.capitalQuestion ? "" : " (statut contesté)") || undefined} source={wd} />
          {wb("population", (n) => formatBigFr(n) + " hab.")}
          <Fact label="Langues officielles" value={d?.languages.length ? d.languages.join(", ") : undefined} source={wd} />
          <Fact label={d && d.currencies.length > 1 ? "Monnaies" : "Monnaie"} value={d?.currencies.length ? d.currencies.join(", ") : undefined} source={wd} />
          <Fact label="Forme de l'État et du gouvernement" value={d?.government.length ? d.government.join(", ") : undefined} source={wd} />
          {wb("lifeExpectancy", (n) => formatNumberFr(n, 1) + " ans")}
        </div>
        {country.note && <SourceNote>{country.note}</SourceNote>}
        {snapshotDate && <SourceNote>Wikidata ne répond pas pour le moment : données Wikidata du {formatDateFr(snapshotDate)}.</SourceNote>}
        {details.status === "rejected" && <SourceNote>Les données Wikidata sont indisponibles pour le moment.</SourceNote>}
      </Section>

      <Section title="Dirigeants actuels" action={<Link href={`/${lang}/dirigeants`} className="text-sm font-medium text-accent">Tous les dirigeants</Link>}>
        {leaders.status === "fulfilled" ? (
          (() => {
            const slots = leaders.value.filter((s) => s.country === iso);
            // Même personne aux deux postes (régime présidentiel) : une seule carte.
            const same = slots.length === 2 && slots[0].leader && slots[0].leader.qid === slots[1].leader?.qid;
            return (
              <div className="grid gap-3 sm:grid-cols-2">
                {(same ? [slots[0]] : slots).map((s) => (
                  <LeaderCard key={s.role} slot={s} lang={lang} both={!!same} />
                ))}
              </div>
            );
          })()
        ) : (
          <Unavailable what="Dirigeants" />
        )}
        <SourceNote>
          Source : {wd}. Les fonctions sont mises à jour automatiquement chaque jour. Quand les données sont ambiguës, Worldly l&apos;indique au lieu de choisir.
        </SourceNote>
      </Section>

      <Section title="Comment fonctionne le pouvoir">
        <HowPowerWorks iso={iso} />
      </Section>

      {institutionsOf(iso).length > 0 && (
        <Section title="Membre de">
          <ul className="flex flex-wrap gap-2">
            {institutionsOf(iso).map((i) => (
              <li key={i.qid}>
                <Link href={`/${lang}/institutions/${i.qid.toLowerCase()}`} className="inline-flex min-h-9 items-center rounded-full border border-line bg-surface px-3 text-sm hover:border-accent">{i.short.length < 40 ? i.short : i.name}</Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Dirigeants successifs">
        <Suspense fallback={<Skeleton lines={1} />}>
          <PastLeaders lang={lang} countryQid={country.qid} />
        </Suspense>
      </Section>

      <Section title="Économie">
        <div className="grid grid-cols-2 gap-3">
          {wb("gdp", (n) => formatBigFr(n) + " $")}
          {wb("gdpPerCapita", (n) => formatNumberFr(n) + " $")}
        </div>
      </Section>

      <Section title="Présentation">
        {summary ? (
          <Box>
            <p className="leading-relaxed">{summary.extract}</p>
            <p className="mt-3 text-sm">
              <ExtLink href={summary.url}>Lire l&apos;article complet sur Wikipédia</ExtLink>
            </p>
            <SourceNote>
              Résumé de l&apos;article « {summary.title} » de Wikipédia · <ExtLink href={WIKI_LICENSE.url}>{WIKI_LICENSE.name}</ExtLink>
            </SourceNote>
          </Box>
        ) : (
          <Unavailable what="Présentation" />
        )}
      </Section>

      <div className="mt-8">
        <h2 className="mb-4 font-display text-2xl font-semibold">Histoire</h2>
        <Suspense fallback={<Skeleton lines={2} />}>
          <CountryHistorySection countryQid={country.qid} countryName={country.name} />
        </Suspense>
        <Suspense fallback={<Skeleton lines={2} />}>
          <HistoryKnowledge iso={iso} lang={lang} />
        </Suspense>
      </div>
    </>
  );
}
