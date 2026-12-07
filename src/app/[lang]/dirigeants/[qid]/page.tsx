import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FavoriteButton } from "@/components/FavoriteButton";
import { Box, ExtLink, Page, Section, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { asLocale, type Locale } from "@/i18n/config";
import { fr } from "@/i18n/fr";
import { getT } from "@/i18n/t";
import { countryName, flagUrl } from "@/lib/countries";
import { formatDate } from "@/lib/date";
import { getLeaders, getPerson } from "@/server/data/wikidata";
import { WIKI_LICENSE, getImageCredit, getWikiSections, getWikiSummary } from "@/server/data/wikimedia";

const validQid = (q: string) => /^q\d+$/i.test(q);

export async function generateMetadata({ params }: PageProps<"/[lang]/dirigeants/[qid]">): Promise<Metadata> {
  const { qid, lang } = await params;
  const t = getT(asLocale(lang));
  if (!validQid(qid)) return { title: t("Dirigeant") };
  const p = await getPerson(qid.toUpperCase(), asLocale(lang)).catch(() => null);
  return { title: p?.name ?? t("Dirigeant") };
}

export default function LeaderPage({ params }: PageProps<"/[lang]/dirigeants/[qid]">) {
  return (
    <Suspense fallback={<Page title=""><Skeleton lines={4} /></Page>}>
      <LeaderBody params={params} />
    </Suspense>
  );
}

async function LeaderBody({ params }: { params: PageProps<"/[lang]/dirigeants/[qid]">["params"] }) {
  const { lang, qid } = await params;
  if (!validQid(qid)) notFound();
  return <LeaderContent lang={asLocale(lang)} qid={qid.toUpperCase()} />;
}

async function LeaderContent({ lang, qid }: { lang: Locale; qid: string }) {
  const t = getT(lang);
  const [person, leaders] = await Promise.all([getPerson(qid, lang).catch(() => null), getLeaders().catch(() => [])]);
  if (!person) notFound();
  // Worldly ne présente comme « dirigeant actuel » que les personnes identifiées sans ambiguïté.
  const offices = leaders.filter((s) => s.status === "ok" && s.leader?.qid === qid);
  const [summary, credit, sections] = await Promise.all([
    person.wikiTitle ? getWikiSummary(person.wikiTitle, lang) : null,
    person.image ? getImageCredit(person.image) : null,
    person.wikiTitle ? getWikiSections(person.wikiTitle, lang) : [],
  ]);
  // Parties de l'article utiles pour juger l'action et la perception (bilan, critiques, popularité…).
  // Mots repérés dans les six langues de l'application.
  const KEY = new RegExp(
    [
      "bilan|controvers|critique|polémique|popularit|sondage|opinion|réception|héritage|perception|affaire|scandale|droits de l'homme|réalisations|politique (intérieure|économique|étrangère)|mandat|présidence|gouvernement",
      "legacy|criticism|public (image|opinion)|approval|reception|scandal|human rights|domestic policy|foreign policy|economic policy|presidency|premiership|tenure",
      "legado|crítica|polémica|popularidad|encuesta|escándalo|derechos humanos|política (interior|exterior|económica)|presidencia|gobierno|mandato",
      "إرث|انتقاد|جدل|شعبية|استطلاع|فضيحة|حقوق الإنسان|سياسة|رئاسة|حكومة|ولاية",
      "评价|争议|批评|民意|支持率|丑闻|人权|政策|任期|总统|执政|政府",
      "оценк|критик|наследие|популярност|опрос|скандал|права человека|политика|президентств|правлени|правительств",
    ].join("|"),
    "i",
  );
  const keySections = sections.filter((x) => KEY.test(x.title)).slice(0, 14);
  const articleUrl = person.wikiTitle ? `https://${lang}.wikipedia.org/wiki/` + encodeURIComponent(person.wikiTitle.replace(/ /g, "_")) : null;
  const back = offices[0] ? { href: `/${lang}/pays/${offices[0].country.toLowerCase()}`, label: countryName(offices[0].country, lang) } : { href: `/${lang}/dirigeants`, label: t("Dirigeants") };

  return (
    <Page back={back} title={person.name} subtitle={person.description}>
      <div className="-mt-2 mb-6">
        <FavoriteButton type="leader" id={qid} label={person.name} href={`/${lang}/dirigeants/${qid.toLowerCase()}`} />
      </div>

      {person.image && (
        <figure className="mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${person.image}?width=480`} alt={t("Portrait : {name}", { name: person.name })} className="max-h-80 rounded-3xl border border-line object-cover" />
          <figcaption className="mt-2 text-xs text-muted">
            {credit ? (
              <>
                {t("Photo :")} {credit.author ?? t("auteur non indiqué")} · {credit.licenseUrl ? <ExtLink href={credit.licenseUrl}>{credit.license}</ExtLink> : credit.license} · <ExtLink href={credit.pageUrl}>Wikimedia Commons</ExtLink>
              </>
            ) : (
              <ExtLink href={person.image}>{t("Photo :")} Wikimedia Commons</ExtLink>
            )}
          </figcaption>
        </figure>
      )}

      <Section title={t("Fonctions actuelles")}>
        {offices.length ? (
          <div className="space-y-2">
            {offices.map((s) => {
              return (
                <Link key={s.country + s.role} href={`/${lang}/pays/${s.country.toLowerCase()}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-accent">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={flagUrl(s.country)} alt="" className="h-6 w-8 rounded-sm border border-line object-cover" />
                  <span>
                    <span className="block font-semibold">{t(fr.roles[s.role])} · {countryName(s.country, lang)}</span>
                    {s.leader?.start && <span className="block text-sm text-muted">{t("Depuis le {date}", { date: formatDate(s.leader.start, lang) })}</span>}
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <Box className="text-sm text-muted">{t("Aucune fonction de chef d'État ou de gouvernement identifiée sans ambiguïté pour cette personne.")}</Box>
        )}
        <SourceNote>
          {t("Source :")} <ExtLink href={`https://www.wikidata.org/wiki/${qid}`}>Wikidata ({qid})</ExtLink>{t(", mis à jour chaque jour.")}
        </SourceNote>
      </Section>

      <Section title={t("Action, bilan et perception")}>
        {keySections.length && articleUrl ? (
          <Box>
            <p className="text-sm text-muted">{t("Les parties de son article Wikipédia qui traitent de son action, des critiques et de la façon dont la population la perçoit :")}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {keySections.map((x) => (
                <li key={x.anchor}>
                  <a href={`${articleUrl}#${x.anchor}`} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm hover:border-accent">{x.title}</a>
                </li>
              ))}
            </ul>
            <SourceNote>
              {t("Un résumé équilibré (ce que la personne a apporté, les critiques, l'opinion dans le pays d'après des sondages sourcés) sera rédigé avec l'IA à partir de sources citées, puis relu, quand le Professeur de Worldly sera activé.")}
            </SourceNote>
          </Box>
        ) : (
          <Box className="text-sm text-muted">{t("Aucune partie « bilan », « controverses » ou « popularité » trouvée dans son article Wikipédia.")}</Box>
        )}
      </Section>

      <Section title={t("Parcours")}>
        {summary ? (
          <Box>
            <p className="leading-relaxed" dir="auto">{summary.extract}</p>
            <p className="mt-3 text-sm">
              <ExtLink href={summary.url}>{t("Lire l'article complet sur Wikipédia")}</ExtLink>
            </p>
            <SourceNote>
              {t("Résumé de l'article « {title} » de Wikipédia", { title: summary.title })} · <ExtLink href={WIKI_LICENSE.url}>{WIKI_LICENSE.name}</ExtLink>.{" "}
              {t("Les décisions, réalisations et controverses documentées seront ajoutées par la rédaction, avec leurs sources.")}
            </SourceNote>
          </Box>
        ) : (
          <Unavailable what="Parcours" />
        )}
      </Section>
    </Page>
  );
}
