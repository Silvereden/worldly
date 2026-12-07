import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Box, ExtLink, Page, Section, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { asLocale } from "@/i18n/config";
import { fr } from "@/i18n/fr";
import { getT, type T } from "@/i18n/t";
import { COUNTRIES, REGION_ORDER, countryName, flagUrl } from "@/lib/countries";
import { editionDate, editionLabel } from "@/lib/date";
import { WIKI_LICENSE, anecdotesUrl, getAnecdotes, getOnThisDay } from "@/server/data/wikimedia";

export default async function TodayPage({ params }: PageProps<"/[lang]">) {
  const lang = asLocale((await params).lang);
  const t = getT(lang);
  return (
    <Page title={t("Aujourd'hui")} kicker={t("Worldly · comprendre le monde")}>
      <Suspense fallback={<Skeleton lines={4} />}>
        <TodayContent lang={lang} t={t} />
      </Suspense>
    </Page>
  );
}

async function TodayContent({ lang, t }: { lang: string; t: T }) {
  await connection(); // la date du jour dépend de la requête
  const now = new Date();
  const today = editionDate(now);
  const [anecdotes, events] = await Promise.allSettled([getAnecdotes(lang), getOnThisDay(today.month, today.day, lang)]);

  // Pays du jour : on fait tourner les 13 régions, pour donner la même place à toutes.
  const region = REGION_ORDER[today.dayNumber % REGION_ORDER.length];
  const inRegion = COUNTRIES.filter((c) => c.region === region);
  const country = inRegion[Math.floor(today.dayNumber / REGION_ORDER.length) % inRegion.length];
  const hasAnecdotes = anecdotes.status === "fulfilled" && anecdotes.value.length > 0;

  return (
    <>
      <p className="-mt-4 mb-6 text-lg text-muted">{editionLabel(now, lang)}</p>

      <Link href={`/${lang}/live`} className="mb-8 flex items-center gap-3 rounded-3xl border border-line bg-surface p-4 transition hover:border-accent">
        <span className="size-2.5 shrink-0 animate-pulse rounded-full bg-bad" aria-hidden />
        <span className="flex-1">
          <span className="block font-semibold">{t("En direct")}</span>
          <span className="block text-sm text-muted">{t("Les derniers titres des médias du monde entier, non vérifiés")}</span>
        </span>
        <span className="text-xl text-muted rtl:rotate-180" aria-hidden>›</span>
      </Link>

      {/* « Le savais-tu ? » n'existe, vérifié, qu'en français et en anglais : ailleurs la section est masquée */}
      {(lang === "fr" || lang === "en") && (
        <Section title={t("Le savais-tu ?")} action={<Link href={`/${lang}/savais-tu`} className="text-sm font-medium text-accent">{t("Toutes les anecdotes")}</Link>}>
          {hasAnecdotes ? (
            (() => {
              const a = anecdotes.value[today.dayNumber % anecdotes.value.length];
              return (
                <div className="rounded-3xl bg-[#1d1b19] p-6 text-[#f5efe4]">
                  <p className="font-display text-xl leading-snug">{a.text}</p>
                  {a.link && (
                    <a href={a.link.url} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm font-semibold text-[#f0b27a] underline underline-offset-2">
                      {t("En savoir plus : {title}", { title: a.link.title })}
                    </a>
                  )}
                  <p className="mt-3 text-xs text-[#b9b0a2]">
                    {t("Source : rubrique « Le saviez-vous ? » de Wikipédia, anecdotes vérifiées et sourcées par ses contributeurs")} ·{" "}
                    <a href={anecdotesUrl(lang)} target="_blank" rel="noreferrer" className="underline">Wikipédia</a> ·{" "}
                    <a href={WIKI_LICENSE.url} target="_blank" rel="noreferrer" className="underline">{WIKI_LICENSE.name}</a>
                  </p>
                </div>
              );
            })()
          ) : (
            <Unavailable what="Le savais-tu" />
          )}
        </Section>
      )}

      <Section title={t("Ce jour-là")} action={<Link href={`/${lang}/ce-jour-la`} className="text-sm font-medium text-accent">{t("Tout voir")}</Link>}>
        {events.status === "fulfilled" && events.value.length ? (
          <Box className="divide-y divide-line py-2">
            {events.value.slice(0, 4).map((e) => (
              <div key={e.year + e.text} className="flex gap-4 py-3">
                <span className="w-14 shrink-0 font-display text-xl font-semibold tabular-nums">{e.year}</span>
                <p className="leading-relaxed" dir="auto">
                  {e.text} {e.link && <ExtLink href={e.link.url}>{t("Lire")}</ExtLink>}
                </p>
              </div>
            ))}
          </Box>
        ) : (
          <Unavailable what="Ce jour-là" />
        )}
        <SourceNote>
          {t("Source : sélection « Éphéméride » de Wikipédia (API Wikimedia)")} · {WIKI_LICENSE.name}.{" "}
          {t("Cette sélection reste majoritairement européenne et américaine ; un rééquilibrage par région est prévu avec la base de données éditoriale.")}
        </SourceNote>
      </Section>

      <Section title={t("Un pays à découvrir")}>
        <Link href={`/${lang}/pays/${country.iso.toLowerCase()}`} className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 transition hover:border-accent">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={flagUrl(country.iso)} alt="" className="h-12 w-16 rounded-md border border-line object-cover" />
          <div>
            <p className="text-sm text-muted">{t(fr.regions[country.region])}</p>
            <p className="font-display text-2xl font-semibold">{countryName(country.iso, lang)}</p>
          </div>
          <span className="ms-auto text-xl text-muted rtl:rotate-180" aria-hidden>›</span>
        </Link>
        <SourceNote>{t("Chaque jour, une région différente parmi les 13, pour que toutes aient la même place.")}</SourceNote>
      </Section>

      <p className="mt-10 text-center text-sm text-muted">{t("Vous êtes à jour pour aujourd'hui.")}</p>
    </>
  );
}
