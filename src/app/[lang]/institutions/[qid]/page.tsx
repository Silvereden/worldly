import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Box, ExtLink, Page, Section, Skeleton, SourceNote } from "@/components/Page";
import { asLocale, INTL_LOCALE, type Locale } from "@/i18n/config";
import { getT, type T } from "@/i18n/t";
import { countryName, flagUrl } from "@/lib/countries";
import { formatDate } from "@/lib/date";
import { INSTITUTIONS_DATA, institutionByQid } from "@/lib/institutions";
import { getArticleSections, type ArticleSection } from "@/server/data/animals";
import { entityInfo } from "@/server/data/wikidata";
import { WIKI_LICENSE, getWikiSummary } from "@/server/data/wikimedia";

export async function generateMetadata({ params }: PageProps<"/[lang]/institutions/[qid]">): Promise<Metadata> {
  const { qid, lang: raw } = await params;
  const lang = asLocale(raw);
  const inst = institutionByQid(qid);
  if (!inst) return { title: "Institution" };
  const name = lang === "fr" ? inst.name : ((await entityInfo([inst.qid], lang).catch(() => ({}) as Awaited<ReturnType<typeof entityInfo>>))[inst.qid]?.label ?? inst.name);
  return { title: name };
}

export default function InstitutionPage({ params }: PageProps<"/[lang]/institutions/[qid]">) {
  return (
    <Suspense fallback={<Page title="…"><Skeleton lines={4} /></Page>}>
      <Body params={params} />
    </Suspense>
  );
}

// Classement des parties de l'article Wikipédia, d'après leur titre dans les six langues
const KINDS = [
  {
    key: "history",
    title: "Histoire",
    re: /histoire|historique|création|origine|fondation|genèse|chronologie|évolution|élargissement|history|background|founding|enlargement|historia|fundación|ampliación|تاريخ|تأسيس|نشأة|توسع|历史|歷史|沿革|成立|扩大|истори|создани|основани|расширени/i,
  },
  {
    key: "goals",
    title: "Objectifs et missions",
    re: /objectif|mission|rôle|but|mandat|compétence|principe|valeur|charte|action|activité|programme|purpose|aims|goals|objectives|role|functions|activities|principles|charter|objetivo|misión|función|funciones|actividades|principios|carta|أهداف|هدف|مهام|دور|ميثاق|أنشطة|宗旨|目标|目標|职能|職能|任务|活动|原则|宪章|цел|задач|функци|деятельност|принцип|устав/i,
  },
  {
    key: "how",
    title: "Fonctionnement et réunions",
    re: /fonctionnement|organisation|institution|structure|organe|session|réunion|sommet|composition|gouvernance|décision|vote|présidence|secrétariat|budget|financement|siège|organization|organisation|governance|structure|summit|meeting|membership|decision|voting|secretariat|funding|headquarters|organización|estructura|cumbre|reunión|votación|secretaría|financiación|sede|هيكل|تنظيم|قمة|اجتماع|عضوية|تصويت|أمانة|تمويل|مقر|组织|組織|结构|結構|机构|機構|峰会|会议|會議|成员|表决|秘书处|预算|总部|структур|организац|саммит|заседани|членств|голосовани|секретариат|бюджет|штаб/i,
  },
] as const;

async function Body({ params }: { params: PageProps<"/[lang]/institutions/[qid]">["params"] }) {
  const { qid } = await params;
  const lang = asLocale((await params).lang);
  const t = getT(lang);
  const inst = institutionByQid(qid);
  if (!inst) notFound();
  const leader = inst.leaders?.[0];
  const members = (inst.members ?? []).map((iso) => ({ iso, name: countryName(iso, lang) })).sort((a, b) => a.name.localeCompare(b.name, INTL_LOCALE[lang]));
  // Données précalculées en français : ailleurs, nom, article et dirigeant viennent de Wikidata dans la langue choisie.
  const info = lang === "fr" ? {} : await entityInfo([inst.qid, ...(leader ? [leader.qid] : [])], lang).catch(() => ({}) as Awaited<ReturnType<typeof entityInfo>>);
  const name = info[inst.qid]?.label ?? inst.name;
  const wikiTitle = lang === "fr" ? inst.name : info[inst.qid]?.wiki;
  const summary = lang === "fr" ? inst.summary : wikiTitle ? ((await getWikiSummary(wikiTitle, lang))?.extract ?? null) : null;

  return (
    <Page
      back={{ href: `/${lang}/institutions`, label: t("Institutions") }}
      kicker={t(inst.group)}
      title={
        <span className="flex items-center gap-4">
          {inst.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`${inst.logo}?width=160`} alt="" className="size-14 shrink-0 rounded bg-white object-contain p-1" />
          )}
          {name}
        </span>
      }
    >
      {summary && <p className="-mt-2 mb-6 text-lg leading-relaxed" dir="auto">{summary}</p>}

      <Section title={t("Repères")}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Box>
            <p className="text-xs text-muted">{t("Siège")}</p>
            <p className="mt-1 font-semibold">{inst.seats.join(" · ") || t("Non renseigné")}</p>
          </Box>
          <Box>
            <p className="text-xs text-muted">{t("Création")}</p>
            <p className="mt-1 font-semibold">{inst.founded ?? t("Non renseignée")}</p>
          </Box>
          <Box>
            <p className="text-xs text-muted">{leader?.office && lang === "fr" ? <span className="first-letter:uppercase">{leader.office}</span> : t("Dirigeant actuel")}</p>
            {leader ? (
              <div className="mt-1 flex items-center gap-3">
                {leader.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`${leader.image}?width=96`} alt="" className="size-11 rounded-full object-cover" />
                )}
                <p className="font-semibold">{info[leader.qid]?.label ?? leader.name}</p>
              </div>
            ) : (
              <p className="mt-1 text-muted">{t("Non renseigné dans Wikidata")}</p>
            )}
          </Box>
          <Box>
            <p className="text-xs text-muted">{t((inst.languages?.length ?? 0) > 1 ? "Langues officielles" : "Langue officielle")}</p>
            <p className="mt-1 font-semibold">{inst.languages?.length ? inst.languages.join(", ") : t("Non renseignées")}</p>
          </Box>
        </div>
      </Section>

      <Suspense fallback={<Skeleton lines={3} />}>
        {wikiTitle && <ArticleParts title={wikiTitle} lang={lang} t={t} />}
      </Suspense>

      <Section title={members.length ? t("Pays membres ({n})", { n: members.length }) : t("Pays membres")}>
        {members.length ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {members.map((c) => (
              <li key={c.iso}>
                <Link href={`/${lang}/pays/${c.iso.toLowerCase()}`} className="flex items-center gap-2 rounded-xl border border-line bg-surface p-2 text-sm hover:border-accent">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={flagUrl(c.iso)} alt="" loading="lazy" className="h-4 w-6 rounded-sm border border-line object-cover" />
                  <span className="truncate">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Box className="text-sm text-muted">{t("La liste des membres n'est pas renseignée dans Wikidata pour cette institution (c'est souvent le cas pour les organes d'une organisation, comme une cour ou une commission).")}</Box>
        )}
      </Section>

      <SourceNote>
        {t("Repères et membres :")} <ExtLink href={`https://www.wikidata.org/wiki/${inst.qid}`}>Wikidata</ExtLink>
        {t(", données du {date}.", { date: formatDate(INSTITUTIONS_DATA.fetchedAt, lang) })}{" "}
        {wikiTitle && (
          <>
            {t("Textes : article")} « <ExtLink href={`https://${lang}.wikipedia.org/wiki/${encodeURIComponent(wikiTitle.replace(/ /g, "_"))}`}>{wikiTitle}</ExtLink> » {t("de Wikipédia")} ·{" "}
            <ExtLink href={WIKI_LICENSE.url}>{WIKI_LICENSE.name}</ExtLink>.
          </>
        )}
      </SourceNote>
    </Page>
  );
}

function Part({ s, url, open, t }: { s: ArticleSection; url: string; open: boolean; t: T }) {
  const text = s.text.length > 3000 ? s.text.slice(0, s.text.lastIndexOf(" ", 3000)) + "…" : s.text;
  return (
    <details className="group rounded-3xl border border-line bg-surface" open={open}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 py-3 font-semibold">
        {s.title}
        <span className="text-muted transition group-open:rotate-90" aria-hidden>›</span>
      </summary>
      <div className="border-t border-line px-5 py-4">
        {text.split("\n").map((p, k) => (
          <p key={k} className="mb-2 leading-relaxed last:mb-0" dir="auto">{p}</p>
        ))}
        <a href={`${url}#${encodeURIComponent(s.anchor)}`} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-accent underline">
          {t("Lire toute la partie sur Wikipédia")}
        </a>
      </div>
    </details>
  );
}

async function ArticleParts({ title, lang, t }: { title: string; lang: Locale; t: T }) {
  const sections = await getArticleSections(title, lang).catch(() => [] as ArticleSection[]);
  if (!sections.length) return null;
  const url = `https://${lang}.wikipedia.org/wiki/` + encodeURIComponent(title.replace(/ /g, "_"));
  const used = new Set<string>();
  const grouped = KINDS.map((k) => {
    const list = sections.filter((s) => !used.has(s.anchor) && k.re.test(s.title));
    list.forEach((s) => used.add(s.anchor));
    return { ...k, list };
  });
  const others = sections.filter((s) => !used.has(s.anchor));
  return (
    <>
      {grouped.filter((g) => g.list.length).map((g) => (
        <Section key={g.key} title={t(g.title)}>
          <div className="space-y-2">
            {g.list.map((s, i) => (
              <Part key={s.anchor} s={s} url={url} t={t} open={g.key === "history" && i === 0} />
            ))}
          </div>
        </Section>
      ))}
      {others.length > 0 && (
        <Section title={t("Pour aller plus loin")}>
          <div className="space-y-2">
            {others.map((s) => (
              <Part key={s.anchor} s={s} url={url} t={t} open={false} />
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
