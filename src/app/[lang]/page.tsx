import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Box, ExtLink, Page, Section, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { fr } from "@/i18n/fr";
import { COUNTRIES, REGION_ORDER, flagUrl } from "@/lib/countries";
import { editionDate } from "@/lib/date";
import { ANECDOTES_URL, WIKI_LICENSE, getAnecdotes, getOnThisDay } from "@/server/data/wikimedia";

export default async function TodayPage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  return (
    <Page title="Aujourd'hui" kicker="Worldly · comprendre le monde">
      <Suspense fallback={<Skeleton lines={4} />}>
        <TodayContent lang={lang} />
      </Suspense>
    </Page>
  );
}

async function TodayContent({ lang }: { lang: string }) {
  await connection(); // la date du jour dépend de la requête
  const today = editionDate(new Date());
  const [anecdotes, events] = await Promise.allSettled([getAnecdotes(), getOnThisDay(today.month, today.day)]);

  // Pays du jour : on fait tourner les 13 régions, pour donner la même place à toutes.
  const region = REGION_ORDER[today.dayNumber % REGION_ORDER.length];
  const inRegion = COUNTRIES.filter((c) => c.region === region);
  const country = inRegion[Math.floor(today.dayNumber / REGION_ORDER.length) % inRegion.length];

  return (
    <>
      <p className="-mt-4 mb-6 text-lg text-muted">{today.label}</p>

      <Link href={`/${lang}/live`} className="mb-8 flex items-center gap-3 rounded-3xl border border-line bg-surface p-4 transition hover:border-accent">
        <span className="size-2.5 shrink-0 animate-pulse rounded-full bg-bad" aria-hidden />
        <span className="flex-1">
          <span className="block font-semibold">En direct</span>
          <span className="block text-sm text-muted">Les derniers titres des médias du monde entier, non vérifiés</span>
        </span>
        <span className="text-xl text-muted" aria-hidden>›</span>
      </Link>

      <Section title="Le savais-tu ?" action={<Link href={`/${lang}/savais-tu`} className="text-sm font-medium text-accent">Toutes les anecdotes</Link>}>
        {anecdotes.status === "fulfilled" && anecdotes.value.length ? (
          (() => {
            const a = anecdotes.value[today.dayNumber % anecdotes.value.length];
            return (
              <div className="rounded-3xl bg-[#1d1b19] p-6 text-[#f5efe4]">
                <p className="font-display text-xl leading-snug">{a.text}</p>
                {a.link && (
                  <a href={a.link.url} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm font-semibold text-[#f0b27a] underline underline-offset-2">
                    En savoir plus : {a.link.title}
                  </a>
                )}
                <p className="mt-3 text-xs text-[#b9b0a2]">
                  Source : rubrique « <a href={ANECDOTES_URL} target="_blank" rel="noreferrer" className="underline">Le saviez-vous ?</a> » de Wikipédia, anecdotes vérifiées et sourcées par ses contributeurs ·{" "}
                  <a href={WIKI_LICENSE.url} target="_blank" rel="noreferrer" className="underline">{WIKI_LICENSE.name}</a>
                </p>
              </div>
            );
          })()
        ) : (
          <Unavailable what="Le savais-tu" />
        )}
      </Section>

      <Section title={`Ce jour-là · ${today.day} ${today.label.split(" ").slice(-1)[0]}`} action={<Link href={`/${lang}/ce-jour-la`} className="text-sm font-medium text-accent">Tout voir</Link>}>
        {events.status === "fulfilled" && events.value.length ? (
          <Box className="divide-y divide-line py-2">
            {events.value.slice(0, 4).map((e) => (
              <div key={e.year + e.text} className="flex gap-4 py-3">
                <span className="w-14 shrink-0 font-display text-xl font-semibold tabular-nums">{e.year}</span>
                <p className="leading-relaxed">
                  {e.text} {e.link && <ExtLink href={e.link.url}>Lire</ExtLink>}
                </p>
              </div>
            ))}
          </Box>
        ) : (
          <Unavailable what="Ce jour-là" />
        )}
        <SourceNote>
          Source : sélection « Éphéméride » de Wikipédia (API Wikimedia) · {WIKI_LICENSE.name}. Cette sélection reste majoritairement européenne et américaine ; un rééquilibrage par région est prévu avec la base de données éditoriale.
        </SourceNote>
      </Section>

      <Section title="Un pays à découvrir">
        <Link href={`/${lang}/pays/${country.iso.toLowerCase()}`} className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 transition hover:border-accent">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={flagUrl(country.iso)} alt="" className="h-12 w-16 rounded-md border border-line object-cover" />
          <div>
            <p className="text-sm text-muted">{fr.regions[country.region]}</p>
            <p className="font-display text-2xl font-semibold">{country.name}</p>
          </div>
          <span className="ms-auto text-xl text-muted" aria-hidden>›</span>
        </Link>
        <SourceNote>Chaque jour, une région différente parmi les 13, pour que toutes aient la même place.</SourceNote>
      </Section>

      <p className="mt-10 text-center text-sm text-muted">Vous êtes à jour pour aujourd&apos;hui.</p>
    </>
  );
}
