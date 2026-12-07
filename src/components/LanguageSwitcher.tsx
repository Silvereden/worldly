"use client";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LOCALES, LOCALE_NAMES, type Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";

/** Sélecteur de langue (6 langues de l'ONU). Garde la même page et mémorise le choix (cookie). */
export function LanguageSwitcher() {
  const { lang, t } = useI18n();
  const pathname = usePathname() ?? `/${lang}`;
  const [open, setOpen] = useState(false);
  const hrefFor = (l: Locale) => `/${l}${pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "")}`;

  return (
    <div className="fixed end-3 top-[max(0.75rem,env(safe-area-inset-top))] z-50">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={t("Changer de langue")}
        className="flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-surface/95 px-3 text-sm font-semibold shadow-sm backdrop-blur"
      >
        <span aria-hidden>🌐</span> {lang.toUpperCase()}
      </button>
      {open && (
        <ul className="absolute end-0 mt-2 w-44 overflow-hidden rounded-2xl border border-line bg-surface py-1 shadow-lg" role="menu">
          {LOCALES.map((l) => (
            <li key={l} role="none">
              <a
                role="menuitem"
                href={hrefFor(l)}
                hrefLang={l}
                lang={l}
                aria-current={l === lang ? "true" : undefined}
                onClick={() => {
                  document.cookie = `worldly-lang=${l}; path=/; max-age=31536000; samesite=lax`;
                }}
                className={`flex min-h-11 items-center justify-between px-4 text-sm hover:bg-surface-2 ${l === lang ? "font-bold text-accent" : ""}`}
              >
                {LOCALE_NAMES[l]} <span className="text-xs text-muted">{l.toUpperCase()}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
