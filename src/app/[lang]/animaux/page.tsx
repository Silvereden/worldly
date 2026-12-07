import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExtLink, Page, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { searchAnimals } from "@/server/data/animals";

export const metadata: Metadata = { title: "Animaux du monde" };

const SUGGESTIONS = ["Lion", "Éléphant d'Afrique", "Baleine bleue", "Axolotl", "Okapi", "Manchot empereur", "Pieuvre", "Panda géant", "Abeille domestique", "Tigre", "Ornithorynque", "Dragon de Komodo"];

export default function AnimalsPage({ params, searchParams }: PageProps<"/[lang]/animaux">) {
  return (
    <Page title="Animaux du monde" subtitle="Plus de 1,5 million d'espèces animales sont décrites. Cherchez-en une par son nom courant ou scientifique.">
      <Suspense fallback={<Skeleton lines={3} />}>
        <AnimalSearch params={params} searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}

async function AnimalSearch({ params, searchParams }: Pick<PageProps<"/[lang]/animaux">, "params" | "searchParams">) {
  const { lang } = await params;
  const q = (await searchParams).q;
  const query = typeof q === "string" ? q.trim().slice(0, 80) : "";
  return (
    <>
      <form action={`/${lang}/animaux`} method="get" role="search" className="flex gap-2">
        <label htmlFor="animal-q" className="sr-only">Rechercher un animal</label>
        <input id="animal-q" name="q" type="search" defaultValue={query} placeholder="🔍 Lion, axolotl, Panthera leo…" className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-surface px-4 outline-none focus:border-accent" />
        <button type="submit" className="min-h-12 rounded-2xl bg-accent px-5 font-semibold text-accent-ink">Chercher</button>
      </form>

      {query ? (
        <Suspense key={query} fallback={<div className="mt-6"><Skeleton lines={3} /></div>}>
          <Results lang={lang} query={query} />
        </Suspense>
      ) : (
        <div className="mt-6">
          <p className="text-sm font-medium text-muted">Quelques idées :</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <Link key={s} href={`/${lang}/animaux?q=${encodeURIComponent(s)}`} className="min-h-10 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium hover:border-accent">
                {s}
              </Link>
            ))}
          </div>
        </div>
      )}
      <SourceNote>
        Sources : <ExtLink href="https://www.wikidata.org">Wikidata</ExtLink>, <ExtLink href="https://www.gbif.org">GBIF</ExtLink> (Système mondial d&apos;information sur la biodiversité), <ExtLink href="https://fr.wikipedia.org">Wikipédia</ExtLink>. Seules les espèces animales présentes dans ces bases sont trouvées.
      </SourceNote>
    </>
  );
}

async function Results({ lang, query }: { lang: string; query: string }) {
  let hits;
  try {
    hits = await searchAnimals(query);
  } catch {
    return <div className="mt-6"><Unavailable what="Recherche d'animaux" /></div>;
  }
  if (!hits.length) return <p className="mt-6 text-muted">Aucune espèce animale trouvée pour « {query} ». Essayez un autre nom, ou le nom scientifique.</p>;
  return (
    <ul className="mt-6 grid gap-2 sm:grid-cols-2">
      {hits.map((h) => (
        <li key={h.qid}>
          <Link href={`/${lang}/animaux/${h.qid.toLowerCase()}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition hover:border-accent">
            {h.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`${h.image}?width=120`} alt="" loading="lazy" className="size-14 shrink-0 rounded-xl object-cover" />
            ) : (
              <span className="size-14 shrink-0 rounded-xl bg-surface-2" aria-hidden />
            )}
            <span className="min-w-0">
              <span className="block truncate font-semibold first-letter:uppercase">{h.name}</span>
              <span className="block truncate text-sm italic text-muted">{h.scientific}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
