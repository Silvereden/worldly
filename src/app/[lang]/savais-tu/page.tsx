import type { Metadata } from "next";
import { Suspense } from "react";
import { Box, ExtLink, Page, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { ANECDOTES_URL, WIKI_LICENSE, getAnecdotes } from "@/server/data/wikimedia";

export const metadata: Metadata = { title: "Le savais-tu ?" };

export default async function DidYouKnowPage({ params }: PageProps<"/[lang]/savais-tu">) {
  const { lang } = await params;
  return (
    <Page title="Le savais-tu ?" subtitle="Des anecdotes étonnantes, chacune reliée à l'article qui la source." back={{ href: `/${lang}`, label: "Aujourd'hui" }}>
      <Suspense fallback={<Skeleton lines={5} />}>
        <Anecdotes />
      </Suspense>
    </Page>
  );
}

async function Anecdotes() {
  let items;
  try {
    items = await getAnecdotes();
  } catch {
    return <Unavailable what="Le savais-tu" />;
  }
  return (
    <>
      <ul className="space-y-3">
        {items.map((a) => (
          <li key={a.text}>
            <Box>
              <p className="leading-relaxed">{a.text}</p>
              {a.link && (
                <p className="mt-2 text-sm text-muted">
                  En savoir plus : <ExtLink href={a.link.url}>{a.link.title}</ExtLink>
                </p>
              )}
            </Box>
          </li>
        ))}
      </ul>
      <SourceNote>
        Source : rubrique « <ExtLink href={ANECDOTES_URL}>Le saviez-vous ?</ExtLink> » de la page d&apos;accueil de Wikipédia en français. Chaque anecdote y est proposée, discutée et vérifiée par les contributeurs avant publication. Licence <ExtLink href={WIKI_LICENSE.url}>{WIKI_LICENSE.name}</ExtLink>.
      </SourceNote>
    </>
  );
}
