import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Box, ExtLink, Page, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { asLocale } from "@/i18n/config";
import { getT, type T } from "@/i18n/t";
import { ANECDOTE_PAGES, WIKI_LICENSE, anecdotesUrl, getAnecdotes } from "@/server/data/wikimedia";

export const metadata: Metadata = { title: "Le savais-tu ?" };

export default async function DidYouKnowPage({ params }: PageProps<"/[lang]/savais-tu">) {
  const lang = asLocale((await params).lang);
  if (!ANECDOTE_PAGES[lang]) notFound(); // rubrique vérifiée seulement en français et en anglais
  const t = getT(lang);
  return (
    <Page title={t("Le savais-tu ?")} subtitle={t("Des anecdotes étonnantes, chacune reliée à l'article qui la source.")} back={{ href: `/${lang}`, label: t("Aujourd'hui") }}>
      <Suspense fallback={<Skeleton lines={5} />}>
        <Anecdotes lang={lang} t={t} />
      </Suspense>
    </Page>
  );
}

async function Anecdotes({ lang, t }: { lang: string; t: T }) {
  let items;
  try {
    items = await getAnecdotes(lang);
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
                  {t("En savoir plus :")} <ExtLink href={a.link.url}>{a.link.title}</ExtLink>
                </p>
              )}
            </Box>
          </li>
        ))}
      </ul>
      <SourceNote>
        {t("Source : rubrique « Le saviez-vous ? » de Wikipédia. Chaque anecdote y est proposée, discutée et vérifiée par les contributeurs avant publication.")}{" "}
        <ExtLink href={anecdotesUrl(lang)}>Wikipédia</ExtLink> · <ExtLink href={WIKI_LICENSE.url}>{WIKI_LICENSE.name}</ExtLink>
      </SourceNote>
    </>
  );
}
