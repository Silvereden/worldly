// Les 6 langues officielles de l'ONU (ARCHITECTURE §3).
export const LOCALES = ["fr", "en", "es", "ar", "zh", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";

/** Nom de chaque langue dans cette langue (pour le sélecteur). */
export const LOCALE_NAMES: Record<Locale, string> = {
  fr: "Français",
  en: "English",
  es: "Español",
  ar: "العربية",
  zh: "中文",
  ru: "Русский",
};

/** Code utilisé pour les dates et les nombres (Intl). */
export const INTL_LOCALE: Record<Locale, string> = { fr: "fr-FR", en: "en-GB", es: "es-ES", ar: "ar", zh: "zh-CN", ru: "ru-RU" };

const RTL = new Set(["ar", "he", "fa", "ur"]);

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function dir(locale: string): "ltr" | "rtl" {
  return RTL.has(locale) ? "rtl" : "ltr";
}

export const asLocale = (value: string): Locale => (isLocale(value) ? value : DEFAULT_LOCALE);
