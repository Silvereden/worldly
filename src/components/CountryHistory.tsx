import Link from "next/link";
import { Box, ExtLink, Section, SourceNote, Unavailable } from "@/components/Page";
import { asLocale } from "@/i18n/config";
import { fr } from "@/i18n/fr";
import { getT, type T } from "@/i18n/t";
import { getCountryHistory, getPastLeaders, type PastLeader } from "@/server/data/wikidata";
import { WIKI_LICENSE, getWikiSections, getWikiSummary } from "@/server/data/wikimedia";

const year = (d?: string) => (d ? d.slice(0, 4).replace(/^-?0*/, (m) => (m.startsWith("-") ? "-" : "")) : "?");
const period = (t: T, start?: string, end?: string) =>
  end ? `${year(start)} – ${year(end)}` : start ? t("depuis {year}", { year: year(start) }) : t("dates inconnues");

// Sections de fin d'article à ne pas lister, dans les six langues
const SKIP = /^(notes|références|voir aussi|bibliographie|liens externes|articles connexes|references|see also|further reading|external links|bibliography|notas|referencias|véase también|bibliografía|enlaces externos|ملاحظات|مراجع|انظر أيضا|وصلات خارجية|参考|参见|外部链接|延伸阅读|注释|примечания|литература|ссылки|см\. также)/i;

/** Liste des dirigeants successifs, par fonction (données Wikidata, personnes réelles uniquement). */
export async function PastLeaders({ lang: rawLang, countryQid }: { lang: string; countryQid: string }) {
  const lang = asLocale(rawLang);
  const t = getT(lang);
  let leaders: PastLeader[];
  try {
    leaders = await getPastLeaders(countryQid, lang);
  } catch {
    return <Unavailable what="Anciens dirigeants" />;
  }
  const roles = (["head_of_state", "head_of_government"] as const).map((r) => ({ role: r, list: leaders.filter((l) => l.role === r) })).filter((g) => g.list.length);
  if (!roles.length) return <Box className="text-sm text-muted">{t("Aucun dirigeant passé n'est renseigné dans Wikidata pour ce pays.")}</Box>;

  return (
    <div className="space-y-4">
      {roles.map(({ role, list }) => (
        <details key={role} className="group rounded-3xl border border-line bg-surface" open={role === "head_of_state"}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 py-3 font-semibold">
            {t(fr.roles[role])} · {t(list.length > 1 ? "{n} personnes" : "{n} personne", { n: list.length })}
            <span className="text-muted transition group-open:rotate-90" aria-hidden>›</span>
          </summary>
          <ol className="divide-y divide-line border-t border-line">
            {list.map((l) => (
              <li key={l.qid + l.start} className="flex items-baseline justify-between gap-3 px-5 py-2.5">
                <Link href={`/${lang}/dirigeants/${l.qid.toLowerCase()}`} className="font-medium hover:text-accent">{l.name}</Link>
                <span className="shrink-0 text-sm tabular-nums text-muted">{period(t, l.start, l.end)}</span>
              </li>
            ))}
          </ol>
        </details>
      ))}
      <SourceNote>
        {t("Source :")} <ExtLink href={`https://www.wikidata.org/wiki/${countryQid}`}>Wikidata</ExtLink>{" "}
        {t("(fonctions de chef de l'État et de chef du gouvernement). La liste peut être incomplète pour les périodes anciennes ; les personnages de fiction présents dans Wikidata sont écartés.")}
      </SourceNote>
    </div>
  );
}

/** Drapeaux successifs et grandes périodes de l'histoire du pays. */
export async function CountryHistorySection({ countryQid, countryName, lang: rawLang }: { countryQid: string; countryName: string; lang: string }) {
  const lang = asLocale(rawLang);
  const t = getT(lang);
  let history;
  try {
    history = await getCountryHistory(countryQid, lang);
  } catch {
    return <Unavailable what="Histoire" />;
  }
  const [summary, sections] = history.historyArticle
    ? await Promise.all([getWikiSummary(history.historyArticle, lang), getWikiSections(history.historyArticle, lang)])
    : [null, []];
  const periods = sections.filter((s) => s.level === 1 && !SKIP.test(s.title));
  const articleUrl = history.historyArticle ? `https://${lang}.wikipedia.org/wiki/` + encodeURIComponent(history.historyArticle) : null;
  const dated = history.flags.filter((f) => f.start || f.end);

  return (
    <div className="space-y-6">
      <Section title={t("Les drapeaux du pays")}>
        {dated.length > 1 ? (
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {history.flags.map((f) => (
              <li key={f.image + f.start} className="rounded-2xl border border-line bg-surface p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${f.image}?width=240`} alt={t("Drapeau : {name}, {period}", { name: countryName, period: period(t, f.start, f.end) })} loading="lazy" className="aspect-[3/2] w-full rounded border border-line bg-surface-2 object-contain" />
                <p className="mt-2 text-sm font-medium tabular-nums">{period(t, f.start, f.end)}</p>
              </li>
            ))}
          </ol>
        ) : (
          <Box className="text-sm text-muted">
            {t("Wikidata ne renseigne que le drapeau actuel de ce pays. Les drapeaux plus anciens seront ajoutés par la rédaction, avec leurs sources.")}
          </Box>
        )}
        <SourceNote>
          {t("Source :")} <ExtLink href={`https://www.wikidata.org/wiki/${countryQid}`}>Wikidata</ExtLink> {t("(drapeaux datés) · images Wikimedia Commons.")}
        </SourceNote>
      </Section>

      <Section title={t("Les grandes périodes")}>
        {summary && articleUrl ? (
          <Box>
            <p className="leading-relaxed" dir="auto">{summary.extract}</p>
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
              {t("Résumé et plan de l'article « {title} » de Wikipédia", { title: summary.title })} · <ExtLink href={WIKI_LICENSE.url}>{WIKI_LICENSE.name}</ExtLink>
            </SourceNote>
          </Box>
        ) : (
          <Box className="text-sm text-muted">{t("Pas d'article « Histoire » relié à ce pays dans Wikidata pour le moment.")}</Box>
        )}
      </Section>
    </div>
  );
}
