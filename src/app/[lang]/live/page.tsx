import type { Metadata } from "next";
import { LiveFeed } from "@/components/LiveFeed";
import { Page } from "@/components/Page";
import { fr } from "@/i18n/fr";
import { REGION_ORDER } from "@/lib/countries";

export const metadata: Metadata = { title: "En direct" };

export default function LivePage() {
  return (
    <Page kicker={<span className="inline-flex items-center gap-2 font-semibold text-bad"><span className="size-2 animate-pulse rounded-full bg-bad" aria-hidden /> En direct</span>} title="Ce qui se dit en ce moment" back={{ href: "/fr", label: "Aujourd'hui" }}>
      <LiveFeed regions={REGION_ORDER.map((r) => ({ code: r, name: fr.regions[r] }))} />
    </Page>
  );
}
