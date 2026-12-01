import type { Metadata } from "next";
import { MePanel } from "@/components/MePanel";
import { Page } from "@/components/Page";

export const metadata: Metadata = { title: "Moi" };

export default async function MePage({ params }: PageProps<"/[lang]/moi">) {
  const { lang } = await params;
  return (
    <Page title="Moi" subtitle="Sans compte : vos favoris et réglages restent sur cet appareil.">
      <MePanel lang={lang} />
    </Page>
  );
}
