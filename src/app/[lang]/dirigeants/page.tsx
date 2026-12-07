import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LeaderCard } from "@/components/LeaderCard";
import { ExtLink, Page, Section, Skeleton, SourceNote, Unavailable } from "@/components/Page";
import { asLocale } from "@/i18n/config";
import { fr } from "@/i18n/fr";
import { getT, type T } from "@/i18n/t";
import { COUNTRIES, REGION_ORDER, countryName, flagUrl } from "@/lib/countries";
import { getLeaders } from "@/server/data/wikidata";

export const metadata: Metadata = { title: "Dirigeants du monde" };

export default async function LeadersPage({ params }: PageProps<"/[lang]/dirigeants">) {
  const lang = asLocale((await params).lang);
  const t = getT(lang);
  return (
    <Page title={t("Dirigeants du monde")} subtitle={t("Chefs d'État et de gouvernement des 194 pays, région par région.")} back={{ href: `/${lang}/explorer`, label: t("Explorer") }}>
      <nav aria-label={t("Régions")} className="mb-6 flex flex-wrap gap-2">
        {REGION_ORDER.map((r) => (
          <a key={r} href={`#${r}`} className="min-h-9 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium hover:border-accent">
            {t(fr.regions[r])}
          </a>
        ))}
      </nav>
      <Suspense fallback={<Skeleton lines={6} />}>
        <LeadersList lang={lang} t={t} />
      </Suspense>
    </Page>
  );
}

async function LeadersList({ lang, t }: { lang: string; t: T }) {
  let slots;
  try {
    slots = await getLeaders();
  } catch {
    return <Unavailable what="Dirigeants" />;
  }
  const ok = slots.filter((s) => s.status === "ok").length;
  const toVerify = slots.filter((s) => s.status === "to_verify").length;
  return (
    <>
      <SourceNote>
        {t("{ok} fonctions identifiées sans ambiguïté, {check} à vérifier, {missing} non renseignées.", { ok, check: toVerify, missing: slots.length - ok - toVerify })} {t("Source :")}{" "}
        <ExtLink href="https://www.wikidata.org">Wikidata</ExtLink>{t(", mis à jour chaque jour.")}
      </SourceNote>
      {REGION_ORDER.map((r) => (
        <Section key={r} title={t(fr.regions[r])}>
          <div id={r} className="scroll-mt-4 space-y-5">
            {COUNTRIES.filter((c) => c.region === r).map((c) => {
              const s = slots.filter((x) => x.country === c.iso);
              const same = s[0]?.leader && s[1]?.leader && s[0].leader.qid === s[1].leader.qid;
              return (
                <div key={c.iso}>
                  <Link href={`/${lang}/pays/${c.iso.toLowerCase()}`} className="mb-2 inline-flex items-center gap-2 font-semibold hover:text-accent">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={flagUrl(c.iso)} alt="" loading="lazy" className="h-4 w-6 rounded-sm border border-line object-cover" />
                    {countryName(c.iso, lang)}
                  </Link>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(same ? [s[0]] : s).map((slot) => (
                      <LeaderCard key={slot.role} slot={slot} lang={lang} compact both={!!same} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      ))}
    </>
  );
}
