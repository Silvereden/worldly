import type { Metadata } from "next";
import data from "@/data/institutions.json";
import { Box, ExtLink, Page, Section, SourceNote } from "@/components/Page";
import { formatDateFr } from "@/lib/date";

export const metadata: Metadata = { title: "Institutions internationales" };

type Inst = { group: string; qid: string; name: string; short: string; seats: string[]; founded: number | null; summary: string | null; logo: string | null };
const { institutions, fetchedAt } = data as { institutions: Inst[]; fetchedAt: string };

export default function InstitutionsPage() {
  const groups = [...new Set(institutions.map((i) => i.group))];
  return (
    <Page title="Institutions internationales" subtitle="Qui fait quoi dans le monde, et où ces organisations ont-elles leur siège ?" back={{ href: "/fr/explorer", label: "Explorer" }}>
      {groups.map((g) => (
        <Section key={g} title={g}>
          <ul className="grid gap-3 sm:grid-cols-2">
            {institutions.filter((i) => i.group === g).map((i) => (
              <li key={i.qid}>
                <Box className="h-full">
                  <div className="flex items-start gap-3">
                    {i.logo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`${i.logo}?width=96`} alt="" loading="lazy" className="size-10 shrink-0 rounded bg-white object-contain p-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold">{i.name}</p>
                      <p className="mt-0.5 text-sm text-muted">
                        {i.seats.length ? <>Siège : <span className="text-ink">{i.seats.join(" · ")}</span></> : "Siège non renseigné"}
                        {i.founded && <> · créée en {i.founded}</>}
                      </p>
                    </div>
                  </div>
                  {i.summary && <p className="mt-3 text-sm leading-relaxed">{i.summary}</p>}
                  <p className="mt-2 text-xs">
                    <ExtLink href={`https://fr.wikipedia.org/wiki/${encodeURIComponent(i.name.replace(/ /g, "_"))}`}>Wikipédia</ExtLink> · <ExtLink href={`https://www.wikidata.org/wiki/${i.qid}`}>Wikidata</ExtLink>
                  </p>
                </Box>
              </li>
            ))}
          </ul>
        </Section>
      ))}
      <SourceNote>
        Sièges et dates de création : Wikidata. Présentations : introduction des articles de Wikipédia (CC BY-SA 4.0). Quand une organisation a plusieurs sièges (par exemple l&apos;Union européenne), tous sont indiqués. Données du {formatDateFr(fetchedAt)}.
      </SourceNote>
    </Page>
  );
}
