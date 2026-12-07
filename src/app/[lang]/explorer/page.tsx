import type { Metadata } from "next";
import Link from "next/link";
import { CountryBrowser } from "@/components/CountryBrowser";
import { Page, Section } from "@/components/Page";
import { asLocale, INTL_LOCALE } from "@/i18n/config";
import { fr } from "@/i18n/fr";
import { getT } from "@/i18n/t";
import { COUNTRIES, REGION_ORDER, capitalName, countryName } from "@/lib/countries";

export const metadata: Metadata = { title: "Explorer" };

export default async function ExplorePage({ params }: PageProps<"/[lang]/explorer">) {
  const lang = asLocale((await params).lang);
  const t = getT(lang);
  const countries = COUNTRIES.map(({ iso, name, region, capitalQuestion }) => ({
    iso,
    name: countryName(iso, lang),
    // Le nom français reste cherchable, quelle que soit la langue
    alias: name,
    region,
    capital: capitalName(iso, lang) + (capitalQuestion ? "" : ` · ${t("statut contesté")}`),
  })).sort((a, b) => a.name.localeCompare(b.name, INTL_LOCALE[lang]));
  const tile = "rounded-3xl border border-line bg-surface p-5 transition hover:border-accent";
  return (
    <Page title={t("Explorer")} subtitle={t("L'encyclopédie du monde.")}>
      <div className="mb-8 grid grid-cols-2 gap-3">
        <a href="#pays" className={tile}>
          <span className="text-sm text-muted">{t("{n} pays", { n: COUNTRIES.length })}</span>
          <span className="mt-4 block font-display text-xl font-semibold">{t("Pays du monde")}</span>
        </a>
        <Link href={`/${lang}/dirigeants`} className={tile}>
          <span className="text-sm text-muted">{t("Chefs d'État et de gouvernement")}</span>
          <span className="mt-4 block font-display text-xl font-semibold">{t("Dirigeants")}</span>
        </Link>
        <Link href={`/${lang}/animaux`} className={`col-span-2 ${tile}`}>
          <span className="text-sm text-muted">{t("Espèces, classification, statut de conservation, où les observer")}</span>
          <span className="mt-4 block font-display text-xl font-semibold">{t("Animaux du monde")}</span>
        </Link>
        <Link href={`/${lang}/institutions`} className={`col-span-2 ${tile}`}>
          <span className="text-sm text-muted">{t("ONU, UE, OTAN, Union africaine… : rôle et siège")}</span>
          <span className="mt-4 block font-display text-xl font-semibold">{t("Institutions internationales")}</span>
        </Link>
      </div>
      <Section title={t("Pays du monde")}>
        <div id="pays">
          <CountryBrowser lang={lang} countries={countries} regions={REGION_ORDER.map((r) => ({ code: r, name: t(fr.regions[r]) }))} />
        </div>
      </Section>
    </Page>
  );
}
