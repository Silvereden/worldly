import type { Metadata } from "next";
import { LiveFeed } from "@/components/LiveFeed";
import { Page } from "@/components/Page";
import { asLocale } from "@/i18n/config";
import { fr } from "@/i18n/fr";
import { getT } from "@/i18n/t";
import { REGION_ORDER } from "@/lib/countries";

export async function generateMetadata({ params }: PageProps<"/[lang]/live">): Promise<Metadata> {
  return { title: getT(asLocale((await params).lang))("En direct") };
}

export default async function LivePage({ params }: PageProps<"/[lang]/live">) {
  const lang = asLocale((await params).lang);
  const t = getT(lang);
  return (
    <Page
      kicker={
        <span className="inline-flex items-center gap-2 font-semibold text-bad">
          <span className="size-2 animate-pulse rounded-full bg-bad" aria-hidden /> {t("En direct")}
        </span>
      }
      title={t("Ce qui se dit en ce moment")}
      back={{ href: `/${lang}`, label: t("Aujourd'hui") }}
    >
      <LiveFeed regions={REGION_ORDER.map((r) => ({ code: r, name: t(fr.regions[r]) }))} />
    </Page>
  );
}
