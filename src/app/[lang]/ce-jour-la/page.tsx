import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Box, ExtLink, Page, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { editionDate } from "@/lib/date";
import { WIKI_LICENSE, getOnThisDay } from "@/server/data/wikimedia";

export const metadata: Metadata = { title: "Ce jour-là dans l'histoire" };

export default async function OnThisDayPage({ params }: PageProps<"/[lang]/ce-jour-la">) {
  const { lang } = await params;
  return (
    <Page title="Ce jour-là" subtitle="Les événements marquants associés à la date du jour." back={{ href: `/${lang}`, label: "Aujourd'hui" }}>
      <Suspense fallback={<Skeleton lines={6} />}>
        <Events />
      </Suspense>
    </Page>
  );
}

async function Events() {
  await connection();
  const today = editionDate(new Date());
  let events;
  try {
    events = await getOnThisDay(today.month, today.day);
  } catch {
    return <Unavailable what="Ce jour-là" />;
  }
  return (
    <>
      <p className="-mt-3 mb-4 text-muted">{today.label}</p>
      <Box className="divide-y divide-line py-2">
        {events.map((e) => (
          <div key={e.year + e.text} className="flex gap-4 py-3">
            <span className="w-14 shrink-0 font-display text-xl font-semibold tabular-nums">{e.year}</span>
            <p className="leading-relaxed">
              {e.text} {e.link && <ExtLink href={e.link.url}>{e.link.title}</ExtLink>}
            </p>
          </div>
        ))}
      </Box>
      <SourceNote>
        Source : sélection « Éphéméride » de Wikipédia en français (API Wikimedia) · {WIKI_LICENSE.name}. Limite connue : cette sélection reste majoritairement européenne et américaine.
      </SourceNote>
    </>
  );
}
