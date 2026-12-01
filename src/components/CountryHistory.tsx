import Link from "next/link";
import { Box, ExtLink, Section, SourceNote, Unavailable } from "@/components/Page";
import { fr } from "@/i18n/fr";
import { getCountryHistory, getPastLeaders, type PastLeader } from "@/server/data/wikidata";
import { WIKI_LICENSE, getWikiSections, getWikiSummary } from "@/server/data/wikimedia";

const year = (d?: string) => (d ? d.slice(0, 4).replace(/^-?0*/, (m) => (m.startsWith("-") ? "-" : "")) : "?");
const period = (start?: string, end?: string) => (end ? `${year(start)} – ${year(end)}` : start ? `depuis ${year(start)}` : "dates inconnues");

/** Liste des dirigeants successifs, par fonction (données Wikidata, personnes réelles uniquement). */
export async function PastLeaders({ lang, countryQid }: { lang: string; countryQid: string }) {
  let leaders: PastLeader[];
  try {
    leaders = await getPastLeaders(countryQid);
  } catch {
    return <Unavailable what="Anciens dirigeants" />;
  }
  const roles = (["head_of_state", "head_of_government"] as const).map((r) => ({ role: r, list: leaders.filter((l) => l.role === r) })).filter((g) => g.list.length);
  if (!roles.length) return <Box className="text-sm text-muted">Aucun dirigeant passé n&apos;est renseigné dans Wikidata pour ce pays.</Box>;

  return (
    <div className="space-y-4">
      {roles.map(({ role, list }) => (
        <details key={role} className="group rounded-3xl border border-line bg-surface" open={role === "head_of_state"}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 py-3 font-semibold">
            {fr.roles[role]} · {list.length} personne{list.length > 1 ? "s" : ""}
            <span className="text-muted transition group-open:rotate-90" aria-hidden>›</span>
          </summary>
          <ol className="divide-y divide-line border-t border-line">
            {list.map((l) => (
              <li key={l.qid + l.start} className="flex items-baseline justify-between gap-3 px-5 py-2.5">
                <Link href={`/${lang}/dirigeants/${l.qid.toLowerCase()}`} className="font-medium hover:text-accent">{l.name}</Link>
                <span className="shrink-0 text-sm tabular-nums text-muted">{period(l.start, l.end)}</span>
              </li>
            ))}
          </ol>
        </details>
      ))}
      <SourceNote>
        Source : <ExtLink href={`https://www.wikidata.org/wiki/${countryQid}`}>Wikidata</ExtLink> (fonctions de chef de l&apos;État et de chef du gouvernement). La liste peut être incomplète pour les périodes anciennes ; les personnages de fiction présents dans Wikidata sont écartés.
      </SourceNote>
    </div>
  );
}

/** Drapeaux successifs et grandes périodes de l'histoire du pays. */
export async function CountryHistorySection({ countryQid, countryName }: { countryQid: string; countryName: string }) {
  let history;
  try {
    history = await getCountryHistory(countryQid);
  } catch {
    return <Unavailable what="Histoire" />;
  }
  const [summary, sections] = history.historyArticle
    ? await Promise.all([getWikiSummary(history.historyArticle), getWikiSections(history.historyArticle)])
    : [null, []];
  const periods = sections.filter((s) => s.level === 1 && !/^(notes|références|voir aussi|bibliographie|liens externes|articles connexes)/i.test(s.title));
  const articleUrl = history.historyArticle ? "https://fr.wikipedia.org/wiki/" + encodeURIComponent(history.historyArticle) : null;
  const dated = history.flags.filter((f) => f.start || f.end);

  return (
    <div className="space-y-6">
      <Section title="Les drapeaux du pays">
        {dated.length > 1 ? (
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {history.flags.map((f) => (
              <li key={f.image + f.start} className="rounded-2xl border border-line bg-surface p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${f.image}?width=240`} alt={`Drapeau : ${countryName}, ${period(f.start, f.end)}`} loading="lazy" className="aspect-[3/2] w-full rounded border border-line bg-surface-2 object-contain" />
                <p className="mt-2 text-sm font-medium tabular-nums">{period(f.start, f.end)}</p>
              </li>
            ))}
          </ol>
        ) : (
          <Box className="text-sm text-muted">
            Wikidata ne renseigne que le drapeau actuel de ce pays. Les drapeaux plus anciens seront ajoutés par la rédaction, avec leurs sources.
          </Box>
        )}
        <SourceNote>
          Source : <ExtLink href={`https://www.wikidata.org/wiki/${countryQid}`}>Wikidata</ExtLink> (drapeaux datés) · images Wikimedia Commons.
        </SourceNote>
      </Section>

      <Section title="Les grandes périodes">
        {summary && articleUrl ? (
          <Box>
            <p className="leading-relaxed">{summary.extract}</p>
            {periods.length > 0 && (
              <ol className="mt-4 space-y-1.5 border-s-2 border-line ps-4">
                {periods.map((p) => (
                  <li key={p.anchor}>
                    <a href={`${articleUrl}#${p.anchor}`} target="_blank" rel="noreferrer" className="hover:text-accent">{p.title}</a>
                  </li>
                ))}
              </ol>
            )}
            <SourceNote>
              Résumé et plan de l&apos;article « {summary.title} » de Wikipédia · <ExtLink href={WIKI_LICENSE.url}>{WIKI_LICENSE.name}</ExtLink>
            </SourceNote>
          </Box>
        ) : (
          <Box className="text-sm text-muted">Pas d&apos;article « Histoire » relié à ce pays dans Wikidata pour le moment.</Box>
        )}
      </Section>
    </div>
  );
}

