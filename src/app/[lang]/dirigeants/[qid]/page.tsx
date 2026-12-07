import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FavoriteButton } from "@/components/FavoriteButton";
import { Box, ExtLink, Page, Section, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { fr } from "@/i18n/fr";
import { countryByIso, flagUrl } from "@/lib/countries";
import { formatDateFr } from "@/lib/date";
import { getLeaders, getPerson } from "@/server/data/wikidata";
import { WIKI_LICENSE, getImageCredit, getWikiSections, getWikiSummary } from "@/server/data/wikimedia";

const validQid = (q: string) => /^q\d+$/i.test(q);

export async function generateMetadata({ params }: PageProps<"/[lang]/dirigeants/[qid]">): Promise<Metadata> {
  const { qid } = await params;
  if (!validQid(qid)) return { title: "Dirigeant" };
  const p = await getPerson(qid.toUpperCase()).catch(() => null);
  return { title: p?.name ?? "Dirigeant" };
}

export default function LeaderPage({ params }: PageProps<"/[lang]/dirigeants/[qid]">) {
  return (
    <Suspense fallback={<Page title="Dirigeant"><Skeleton lines={4} /></Page>}>
      <LeaderBody params={params} />
    </Suspense>
  );
}

async function LeaderBody({ params }: { params: PageProps<"/[lang]/dirigeants/[qid]">["params"] }) {
  const { lang, qid } = await params;
  if (!validQid(qid)) notFound();
  return <LeaderContent lang={lang} qid={qid.toUpperCase()} />;
}

async function LeaderContent({ lang, qid }: { lang: string; qid: string }) {
  const [person, leaders] = await Promise.all([getPerson(qid).catch(() => null), getLeaders().catch(() => [])]);
  if (!person) notFound();
  // Worldly ne présente comme « dirigeant actuel » que les personnes identifiées sans ambiguïté.
  const offices = leaders.filter((s) => s.status === "ok" && s.leader?.qid === qid);
  const [summary, credit, sections] = await Promise.all([
    person.wikiTitle ? getWikiSummary(person.wikiTitle) : null,
    person.image ? getImageCredit(person.image) : null,
    person.wikiTitle ? getWikiSections(person.wikiTitle) : [],
  ]);
  // Parties de l'article utiles pour juger l'action et la perception (bilan, critiques, popularité…).
  const KEY = /bilan|controvers|critique|polémique|popularit|sondage|opinion|réception|héritage|perception|affaire|scandale|droits de l'homme|réalisations|politique (intérieure|économique|étrangère)|mandat|présidence|gouvernement/i;
  const keySections = sections.filter((x) => KEY.test(x.title)).slice(0, 14);
  const articleUrl = person.wikiTitle ? "https://fr.wikipedia.org/wiki/" + encodeURIComponent(person.wikiTitle.replace(/ /g, "_")) : null;
  const back = offices[0] ? { href: `/${lang}/pays/${offices[0].country.toLowerCase()}`, label: countryByIso(offices[0].country)?.name ?? "Pays" } : { href: `/${lang}/dirigeants`, label: "Dirigeants" };

  return (
    <Page back={back} title={person.name} subtitle={person.description}>
      <div className="-mt-2 mb-6">
        <FavoriteButton type="leader" id={qid} label={person.name} href={`/${lang}/dirigeants/${qid.toLowerCase()}`} />
      </div>

      {person.image && (
        <figure className="mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${person.image}?width=480`} alt={`Portrait : ${person.name}`} className="max-h-80 rounded-3xl border border-line object-cover" />
          <figcaption className="mt-2 text-xs text-muted">
            {credit ? (
              <>
                Photo : {credit.author ?? "auteur non indiqué"} · {credit.licenseUrl ? <ExtLink href={credit.licenseUrl}>{credit.license}</ExtLink> : credit.license} · <ExtLink href={credit.pageUrl}>Wikimedia Commons</ExtLink>
              </>
            ) : (
              <ExtLink href={person.image}>Photo : Wikimedia Commons</ExtLink>
            )}
          </figcaption>
        </figure>
      )}

      <Section title="Fonctions actuelles">
        {offices.length ? (
          <div className="space-y-2">
            {offices.map((s) => {
              const c = countryByIso(s.country);
              return (
                <Link key={s.country + s.role} href={`/${lang}/pays/${s.country.toLowerCase()}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-accent">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={flagUrl(s.country)} alt="" className="h-6 w-8 rounded-sm border border-line object-cover" />
                  <span>
                    <span className="block font-semibold">{fr.roles[s.role]} · {c?.name}</span>
                    {s.leader?.start && <span className="block text-sm text-muted">Depuis le {formatDateFr(s.leader.start)}</span>}
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <Box className="text-sm text-muted">Aucune fonction de chef d&apos;État ou de gouvernement identifiée sans ambiguïté pour cette personne.</Box>
        )}
        <SourceNote>
          Source : <ExtLink href={`https://www.wikidata.org/wiki/${qid}`}>Wikidata ({qid})</ExtLink>, mis à jour chaque jour.
        </SourceNote>
      </Section>

      <Section title="Action, bilan et perception">
        {keySections.length && articleUrl ? (
          <Box>
            <p className="text-sm text-muted">Les parties de son article Wikipédia qui traitent de son action, des critiques et de la façon dont la population la perçoit :</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {keySections.map((x) => (
                <li key={x.anchor}>
                  <a href={`${articleUrl}#${x.anchor}`} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm hover:border-accent">{x.title}</a>
                </li>
              ))}
            </ul>
            <SourceNote>
              Un résumé équilibré (ce que la personne a apporté, les critiques, l&apos;opinion dans le pays d&apos;après des sondages sourcés) sera rédigé avec l&apos;IA à partir de sources citées, puis relu, quand le Professeur de Worldly sera activé.
            </SourceNote>
          </Box>
        ) : (
          <Box className="text-sm text-muted">Aucune partie « bilan », « controverses » ou « popularité » trouvée dans son article Wikipédia.</Box>
        )}
      </Section>

      <Section title="Parcours">
        {summary ? (
          <Box>
            <p className="leading-relaxed">{summary.extract}</p>
            <p className="mt-3 text-sm">
              <ExtLink href={summary.url}>Lire l&apos;article complet sur Wikipédia</ExtLink>
            </p>
            <SourceNote>
              Résumé de l&apos;article « {summary.title} » de Wikipédia · <ExtLink href={WIKI_LICENSE.url}>{WIKI_LICENSE.name}</ExtLink>. Les décisions, réalisations et controverses documentées seront ajoutées par la rédaction, avec leurs sources.
            </SourceNote>
          </Box>
        ) : (
          <Unavailable what="Parcours" />
        )}
      </Section>
    </Page>
  );
}
