import type { Metadata } from "next";
import Link from "next/link";
import { CountryBrowser } from "@/components/CountryBrowser";
import { Page, Section } from "@/components/Page";
import { fr } from "@/i18n/fr";
import { COUNTRIES, REGION_ORDER } from "@/lib/countries";

export const metadata: Metadata = { title: "Explorer" };

export default async function ExplorePage({ params }: PageProps<"/[lang]/explorer">) {
  const { lang } = await params;
  const countries = COUNTRIES.map(({ iso, name, region, capitals, capitalQuestion }) => ({
    iso,
    name,
    region,
    capital: (capitals[0] ?? "") + (capitalQuestion ? "" : " · statut contesté"),
  }));
  return (
    <Page title="Explorer" subtitle="L'encyclopédie du monde.">
      <div className="mb-8 grid grid-cols-2 gap-3">
        <a href="#pays" className="rounded-3xl border border-line bg-surface p-5 transition hover:border-accent">
          <span className="text-sm text-muted">{COUNTRIES.length} pays</span>
          <span className="mt-4 block font-display text-xl font-semibold">Pays du monde</span>
        </a>
        <Link href={`/${lang}/dirigeants`} className="rounded-3xl border border-line bg-surface p-5 transition hover:border-accent">
          <span className="text-sm text-muted">Chefs d&apos;État et de gouvernement</span>
          <span className="mt-4 block font-display text-xl font-semibold">Dirigeants</span>
        </Link>
        <Link href={`/${lang}/animaux`} className="col-span-2 rounded-3xl border border-line bg-surface p-5 transition hover:border-accent">
          <span className="text-sm text-muted">Espèces, classification, statut de conservation, où les observer</span>
          <span className="mt-4 block font-display text-xl font-semibold">Animaux du monde</span>
        </Link>
        <Link href={`/${lang}/institutions`} className="col-span-2 rounded-3xl border border-line bg-surface p-5 transition hover:border-accent">
          <span className="text-sm text-muted">ONU, UE, OTAN, Union africaine… : rôle et siège</span>
          <span className="mt-4 block font-display text-xl font-semibold">Institutions internationales</span>
        </Link>
      </div>
      <Section title="Pays du monde">
        <div id="pays">
          <CountryBrowser lang={lang} countries={countries} regions={REGION_ORDER.map((r) => ({ code: r, name: fr.regions[r] }))} />
        </div>
      </Section>
    </Page>
  );
}
