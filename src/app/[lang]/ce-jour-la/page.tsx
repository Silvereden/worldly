import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Box, ExtLink, Page, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { asLocale } from "@/i18n/config";
import { getT, type T } from "@/i18n/t";
import { editionDate, editionLabel } from "@/lib/date";
import { WIKI_LICENSE, getOnThisDay } from "@/server/data/wikimedia";

export const metadata: Metadata = { title: "Ce jour-là dans l'histoire" };

export default async function OnThisDayPage({ params }: PageProps<"/[lang]/ce-jour-la">) {
  const lang = asLocale((await params).lang);
  const t = getT(lang);
  return (
    <Page title={t("Ce jour-là")} subtitle={t("Les événements marquants associés à la date du jour.")} back={{ href: `/${lang}`, label: t("Aujourd'hui") }}>
      <Suspense fallback={<Skeleton lines={6} />}>
        <Events lang={lang} t={t} />
      </Suspense>
    </Page>
  );
}

async function Events({ lang, t }: { lang: string; t: T }) {
  await connection();
  const now = new Date();
  const today = editionDate(now);
  let events;
  try {
    events = await getOnThisDay(today.month, today.day, lang);
  } catch {
    return <Unavailable what="Ce jour-là" />;
  }
  return (
    <>
      <p className="-mt-3 mb-4 text-muted">{editionLabel(now, lang)}</p>
      <Box className="divide-y divide-line py-2">
        {events.map((e) => (
          <div key={e.year + e.text} className="flex gap-4 py-3">
            <span className="w-14 shrink-0 font-display text-xl font-semibold tabular-nums">{e.year}</span>
            <p className="leading-relaxed" dir="auto">
              {e.text} {e.link && <ExtLink href={e.link.url}>{e.link.title}</ExtLink>}
            </p>
          </div>
        ))}
      </Box>
      <SourceNote>
        {t("Source : sélection « Éphéméride » de Wikipédia (API Wikimedia)")} · {WIKI_LICENSE.name}. {t("Limite connue : cette sélection reste majoritairement européenne et américaine.")}
      </SourceNote>
    </>
  );
}
