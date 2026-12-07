"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { fr } from "@/i18n/fr";
import { useI18n } from "@/i18n/I18nProvider";

const TABS = [
  { key: "today", path: "", icon: "☀️", also: ["/savais-tu", "/ce-jour-la", "/live"] },
  { key: "explore", path: "/explorer", icon: "🧭", also: ["/pays", "/dirigeants", "/animaux", "/institutions"] },
  { key: "play", path: "/jouer", icon: "🎲", also: [] },
  { key: "me", path: "/moi", icon: "👤", also: [] },
] as const;

/** Barre d'onglets commune aux 4 sections (en bas sur téléphone). */
export function TabBar({ lang, static: isStatic = false }: { lang: string; static?: boolean }) {
  if (isStatic) return <TabBarView lang={lang} rest={null} />;
  return <ActiveTabBar lang={lang} />;
}

function ActiveTabBar({ lang }: { lang: string }) {
  const pathname = usePathname();

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          const urls = performance.getEntriesByType("resource").map((e) => e.name);
          reg.active?.postMessage({ type: "cache-urls", urls: [location.href, ...urls] });
        })
        .catch(() => {});
    }
  }, []);

  return <TabBarView lang={lang} rest={pathname.slice(`/${lang}`.length)} />;
}

function TabBarView({ lang, rest }: { lang: string; rest: string | null }) {
  const { t } = useI18n();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur" aria-label={t("Navigation principale")}>
      <div className="mx-auto grid max-w-xl grid-cols-4">
        {TABS.map((tab) => {
          const active =
            rest !== null && (tab.path === "" ? rest === "" || tab.also.some((p) => rest.startsWith(p)) : rest.startsWith(tab.path) || tab.also.some((p) => rest.startsWith(p)));
          return (
            <Link
              key={tab.key}
              href={`/${lang}${tab.path}`}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-medium ${active ? "text-accent" : "text-muted"}`}
            >
              <span className={`text-xl ${active ? "" : "grayscale"}`} aria-hidden>
                {tab.icon}
              </span>
              {t(fr.nav[tab.key])}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
