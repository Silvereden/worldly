import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Box, ExtLink, Page, Section, Skeleton, SourceNote } from "@/components/Page";
import { countryByIso, flagUrl } from "@/lib/countries";
import { formatDateFr } from "@/lib/date";
import { INSTITUTIONS_DATA, institutionByQid } from "@/lib/institutions";
import { getArticleSections, type ArticleSection } from "@/server/data/animals";
import { WIKI_LICENSE } from "@/server/data/wikimedia";

export async function generateMetadata({ params }: PageProps<"/[lang]/institutions/[qid]">): Promise<Metadata> {
  const { qid } = await params;
  return { title: institutionByQid(qid)?.name ?? "Institution" };
}

export default function InstitutionPage({ params }: PageProps<"/[lang]/institutions/[qid]">) {
  return (
    <Suspense fallback={<Page title="…"><Skeleton lines={4} /></Page>}>
      <Body params={params} />
    </Suspense>
  );
}

// Classement des parties de l'article Wikipédia
const KINDS = [
  { key: "history", title: "Histoire", re: /histoire|historique|création|origine|fondation|genèse|chronologie|évolution|élargissement/i },
  { key: "goals", title: "Objectifs et missions", re: /objectif|mission|rôle|but|mandat|compétence|principe|valeur|charte|action|activité|programme/i },
  { key: "how", title: "Fonctionnement et réunions", re: /fonctionnement|organisation|institution|structure|organe|session|réunion|sommet|composition|gouvernance|décision|vote|présidence|secrétariat|budget|financement|siège/i },
] as const;

async function Body({ params }: { params: PageProps<"/[lang]/institutions/[qid]">["params"] }) {
  const { lang, qid } = await params;
  const inst = institutionByQid(qid);
  if (!inst) notFound();
  const leader = inst.leaders?.[0];
  const members = (inst.members ?? []).map((iso) => countryByIso(iso)).filter((c): c is NonNullable<typeof c> => !!c).sort((a, b) => a.name.localeCompare(b.name, "fr"));

  return (
    <Page
      back={{ href: `/${lang}/institutions`, label: "Institutions" }}
      kicker={inst.group}
      title={
        <span className="flex items-center gap-4">
          {inst.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`${inst.logo}?width=160`} alt="" className="size-14 shrink-0 rounded bg-white object-contain p-1" />
          )}
          {inst.name}
        </span>
      }
    >
      {inst.summary && <p className="-mt-2 mb-6 text-lg leading-relaxed">{inst.summary}</p>}

      <Section title="Repères">
        <div className="grid gap-3 sm:grid-cols-2">
          <Box>
            <p className="text-xs text-muted">Siège</p>
            <p className="mt-1 font-semibold">{inst.seats.join(" · ") || "Non renseigné"}</p>
          </Box>
          <Box>
            <p className="text-xs text-muted">Création</p>
            <p className="mt-1 font-semibold">{inst.founded ?? "Non renseignée"}</p>
          </Box>
          <Box>
            <p className="text-xs text-muted">{leader?.office ? <span className="first-letter:uppercase">{leader.office}</span> : "Dirigeant actuel"}</p>
            {leader ? (
              <div className="mt-1 flex items-center gap-3">
                {leader.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`${leader.image}?width=96`} alt="" className="size-11 rounded-full object-cover" />
                )}
                <p className="font-semibold">{leader.name}</p>
              </div>
            ) : (
              <p className="mt-1 text-muted">Non renseigné dans Wikidata</p>
            )}
          </Box>
          <Box>
            <p className="text-xs text-muted">{(inst.languages?.length ?? 0) > 1 ? "Langues officielles" : "Langue officielle"}</p>
            <p className="mt-1 font-semibold">{inst.languages?.length ? inst.languages.join(", ") : "Non renseignées"}</p>
          </Box>
        </div>
      </Section>

      <Suspense fallback={<Skeleton lines={3} />}>
        <ArticleParts title={inst.name} />
      </Suspense>

      <Section title={`Pays membres${members.length ? ` (${members.length})` : ""}`}>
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
          <Box className="text-sm text-muted">La liste des membres n&apos;est pas renseignée dans Wikidata pour cette institution (c&apos;est souvent le cas pour les organes d&apos;une organisation, comme une cour ou une commission).</Box>
        )}
      </Section>

      <SourceNote>
        Repères et membres : <ExtLink href={`https://www.wikidata.org/wiki/${inst.qid}`}>Wikidata</ExtLink>, données du {formatDateFr(INSTITUTIONS_DATA.fetchedAt)}. Textes : article « <ExtLink href={`https://fr.wikipedia.org/wiki/${encodeURIComponent(inst.name.replace(/ /g, "_"))}`}>{inst.name}</ExtLink> » de Wikipédia · <ExtLink href={WIKI_LICENSE.url}>{WIKI_LICENSE.name}</ExtLink>.
      </SourceNote>
    </Page>
  );
}

function Part({ s, url, open }: { s: ArticleSection; url: string; open: boolean }) {
  const text = s.text.length > 3000 ? s.text.slice(0, s.text.lastIndexOf(" ", 3000)) + "…" : s.text;
  return (
    <details className="group rounded-3xl border border-line bg-surface" open={open}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 py-3 font-semibold">
        {s.title}
        <span className="text-muted transition group-open:rotate-90" aria-hidden>›</span>
      </summary>
      <div className="border-t border-line px-5 py-4">
        {text.split("\n").map((p, k) => (
          <p key={k} className="mb-2 leading-relaxed last:mb-0">{p}</p>
        ))}
        <a href={`${url}#${encodeURIComponent(s.anchor)}`} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-accent underline">
          Lire toute la partie sur Wikipédia
        </a>
      </div>
    </details>
  );
}

async function ArticleParts({ title }: { title: string }) {
  const sections = await getArticleSections(title).catch(() => [] as ArticleSection[]);
  if (!sections.length) return null;
  const url = "https://fr.wikipedia.org/wiki/" + encodeURIComponent(title.replace(/ /g, "_"));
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
        <Section key={g.key} title={g.title}>
          <div className="space-y-2">
            {g.list.map((s, i) => (
              <Part key={s.anchor} s={s} url={url} open={g.key === "history" && i === 0} />
            ))}
          </div>
        </Section>
      ))}
      {others.length > 0 && (
        <Section title="Pour aller plus loin">
          <div className="space-y-2">
            {others.map((s) => (
              <Part key={s.anchor} s={s} url={url} open={false} />
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
