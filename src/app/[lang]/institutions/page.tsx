import type { Metadata } from "next";
import Link from "next/link";
import { Page, Section, SourceNote } from "@/components/Page";
import { formatDateFr } from "@/lib/date";
import { INSTITUTIONS, INSTITUTIONS_DATA } from "@/lib/institutions";

export const metadata: Metadata = { title: "Institutions internationales" };

export default async function InstitutionsPage({ params }: PageProps<"/[lang]/institutions">) {
  const { lang } = await params;
  const groups = [...new Set(INSTITUTIONS.map((i) => i.group))];
  return (
    <Page title="Institutions internationales" subtitle="Les grandes organisations qui organisent le monde : touchez-en une pour découvrir son histoire, son fonctionnement et ses membres." back={{ href: `/${lang}/explorer`, label: "Explorer" }}>
      {groups.map((g) => (
        <Section key={g} title={g}>
          <ul className="grid gap-3 sm:grid-cols-2">
            {INSTITUTIONS.filter((i) => i.group === g).map((i) => (
              <li key={i.qid}>
                <Link href={`/${lang}/institutions/${i.qid.toLowerCase()}`} className="flex h-full items-start gap-3 rounded-3xl border border-line bg-surface p-4 transition hover:border-accent">
                  {i.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`${i.logo}?width=96`} alt="" loading="lazy" className="size-11 shrink-0 rounded bg-white object-contain p-0.5" />
                  ) : (
                    <span className="size-11 shrink-0 rounded bg-surface-2" aria-hidden />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{i.name}</span>
                    <span className="mt-0.5 block text-sm text-muted">
                      {i.seats[0] ?? "Siège non renseigné"}
                      {i.founded && <> · {i.founded}</>}
                      {!!i.members?.length && <> · {i.members.length} pays membres</>}
                    </span>
                  </span>
                  <span className="text-muted" aria-hidden>›</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ))}
      <SourceNote>Données Wikidata et Wikipédia du {formatDateFr(INSTITUTIONS_DATA.fetchedAt)}.</SourceNote>
    </Page>
  );
}
