import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { FavoriteButton } from "@/components/FavoriteButton";
import { CountryHistorySection, PastLeaders } from "@/components/CountryHistory";
import { HistoryKnowledge, HowPowerWorks } from "@/components/CountryKnowledge";
import { LeaderCard } from "@/components/LeaderCard";
import { Box, ExtLink, Page, Section, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { asLocale } from "@/i18n/config";
import { fr } from "@/i18n/fr";
import { getT, type T } from "@/i18n/t";
import { capitalName, countryByIso, countryName, flagUrl } from "@/lib/countries";
import { institutionsOf } from "@/lib/institutions";
import { formatBig, formatDate, formatNumber } from "@/lib/date";
import { entityInfo, getCountryDetails, getCountryFactsIn, getLeaders } from "@/server/data/wikidata";
import { WIKI_LICENSE, getWikiSummary } from "@/server/data/wikimedia";
import { INDICATORS, getIndicators, type IndicatorKey } from "@/server/data/worldbank";

export async function generateMetadata({ params }: PageProps<"/[lang]/pays/[iso]">): Promise<Metadata> {
  const { iso, lang } = await params;
  return { title: countryByIso(iso) ? countryName(iso, lang) : "Pays" };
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
  const { lang: l, iso } = await params;
  const lang = asLocale(l);
  const t = getT(lang);
  const country = countryByIso(iso);
  if (!country) notFound();
  const name = countryName(country.iso, lang);

  return (
    <Page
      back={{ href: `/${lang}/explorer`, label: t("Explorer") }}
      kicker={`${t(fr.regions[country.region])} · ${t(country.continent)}`}
      title={
        <span className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={flagUrl(country.iso)} alt={t("Drapeau : {name}", { name })} className="h-12 w-16 rounded-md border border-line object-cover" />
          {name}
        </span>
      }
    >
      <div className="-mt-2 mb-6">
        <FavoriteButton type="country" id={country.iso} label={name} href={`/${lang}/pays/${country.iso.toLowerCase()}`} />
      </div>
      <Suspense fallback={<Skeleton lines={4} />}>
        <CountryContent lang={lang} iso={country.iso} t={t} />
      </Suspense>
    </Page>
  );
}

function Fact({ label, value, source, t }: { label: string; value?: string; source: ReactNode; t: T }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-semibold">{value ?? <span className="font-normal text-muted">{t("Non disponible")}</span>}</p>
      <p className="mt-1 text-[11px] text-muted">{source}</p>
    </div>
  );
}

async function CountryContent({ lang, iso, t }: { lang: string; iso: string; t: T }) {
  const country = countryByIso(iso)!;
  const [details, indicators, leaders, translated] = await Promise.allSettled([
    getCountryDetails(),
    getIndicators(),
    getLeaders(),
    // Hors français : langues, monnaies et forme de l'État avec leurs libellés dans la langue choisie
    lang === "fr" ? Promise.resolve(null) : getCountryFactsIn(country.qid, lang),
  ]);
  const base = details.status === "fulfilled" ? details.value.data[iso] : undefined;
  const local = translated.status === "fulfilled" ? translated.value : null;
  const d = local ? { ...base, ...local, wikiTitle: local.wiki } : base;
  const snapshotDate = details.status === "fulfilled" && details.value.fromSnapshot ? details.value.fetchedAt : null;
  const ind = indicators.status === "fulfilled" ? indicators.value : undefined;
  const summary = d?.wikiTitle ? await getWikiSummary(d.wikiTitle, lang) : null;
  const members = institutionsOf(iso);
  const instNames: Awaited<ReturnType<typeof entityInfo>> = lang === "fr" || !members.length ? {} : await entityInfo(members.map((i) => i.qid), lang).catch(() => ({}));
  const wikidataUrl = `https://www.wikidata.org/wiki/${country.qid}`;
  const wd = <ExtLink href={wikidataUrl}>Wikidata</ExtLink>;

  const wb = (key: IndicatorKey, format: (n: number) => string) => {
    const v = ind?.[key][iso];
    return (
      <Fact
        t={t}
        label={t(INDICATORS[key].label)}
        value={v ? format(v.value) : undefined}
        source={v ? <><ExtLink href={v.url}>{t("Banque mondiale")}</ExtLink>, {v.year}</> : t("Banque mondiale")}
      />
    );
  };

  return (
    <>
      <Section title={t("Repères")}>
        <div className="grid grid-cols-2 gap-3">
          <Fact t={t} label={country.capitals.length > 1 ? t("Capitales") : t("Capitale")} value={(lang === "fr" ? country.capitals.join(", ") : capitalName(iso, lang)) + (country.capitalQuestion ? "" : ` (${t("statut contesté")})`) || undefined} source={wd} />
          {wb("population", (n) => t("{n} hab.", { n: formatBig(n, lang) }))}
          <Fact t={t} label={t("Langues officielles")} value={d?.languages?.length ? d.languages.join(", ") : undefined} source={wd} />
          <Fact t={t} label={d?.currencies && d.currencies.length > 1 ? t("Monnaies") : t("Monnaie")} value={d?.currencies?.length ? d.currencies.join(", ") : undefined} source={wd} />
          <Fact t={t} label={t("Forme de l'État et du gouvernement")} value={d?.government?.length ? d.government.join(", ") : undefined} source={wd} />
          {wb("lifeExpectancy", (n) => t("{n} ans", { n: formatNumber(n, lang, 1) }))}
        </div>
        {country.note && <SourceNote>{t(country.note)}</SourceNote>}
        {snapshotDate && !local && <SourceNote>{t("Wikidata ne répond pas pour le moment : données Wikidata du {date}.", { date: formatDate(snapshotDate, lang) })}</SourceNote>}
        {details.status === "rejected" && <SourceNote>{t("Les données Wikidata sont indisponibles pour le moment.")}</SourceNote>}
      </Section>

      <Section title={t("Dirigeants actuels")} action={<Link href={`/${lang}/dirigeants`} className="text-sm font-medium text-accent">{t("Tous les dirigeants")}</Link>}>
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
          {t("Source :")} {wd}. {t("Les fonctions sont mises à jour automatiquement chaque jour. Quand les données sont ambiguës, Worldly l'indique au lieu de choisir.")}
        </SourceNote>
      </Section>

      <Section title={t("Comment fonctionne le pouvoir")}>
        <HowPowerWorks iso={iso} lang={lang} />
      </Section>

      {members.length > 0 && (
        <Section title={t("Membre de")}>
          <ul className="flex flex-wrap gap-2">
            {members.map((i) => (
              <li key={i.qid}>
                <Link href={`/${lang}/institutions/${i.qid.toLowerCase()}`} className="inline-flex min-h-9 items-center rounded-full border border-line bg-surface px-3 text-sm hover:border-accent">{(lang === "fr" ? undefined : instNames[i.qid]?.label) ?? (i.short.length < 40 ? i.short : i.name)}</Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={t("Dirigeants successifs")}>
        <Suspense fallback={<Skeleton lines={1} />}>
          <PastLeaders lang={lang} countryQid={country.qid} />
        </Suspense>
      </Section>

      <Section title={t("Économie")}>
        <div className="grid grid-cols-2 gap-3">
          {wb("gdp", (n) => formatBig(n, lang) + " $")}
          {wb("gdpPerCapita", (n) => formatNumber(n, lang) + " $")}
        </div>
      </Section>

      <Section title={t("Présentation")}>
        {summary ? (
          <Box>
            <p className="leading-relaxed">{summary.extract}</p>
            <p className="mt-3 text-sm">
              <ExtLink href={summary.url}>{t("Lire l'article complet sur Wikipédia")}</ExtLink>
            </p>
            <SourceNote>
              {t("Résumé de l'article « {title} » de Wikipédia", { title: summary.title })} · <ExtLink href={WIKI_LICENSE.url}>{WIKI_LICENSE.name}</ExtLink>
            </SourceNote>
          </Box>
        ) : (
          <Unavailable what="Présentation" />
        )}
      </Section>

      <div className="mt-8">
        <h2 className="mb-4 font-display text-2xl font-semibold">{t("Histoire")}</h2>
        <Suspense fallback={<Skeleton lines={2} />}>
          <CountryHistorySection countryQid={country.qid} countryName={countryName(iso, lang)} lang={lang} />
        </Suspense>
        <Suspense fallback={<Skeleton lines={2} />}>
          <HistoryKnowledge iso={iso} lang={lang} />
        </Suspense>
      </div>
    </>
  );
}
