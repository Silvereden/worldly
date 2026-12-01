// Langues de l'interface (ARCHITECTURE §3). Une langue n'est ajoutée ici que lorsque
// son dictionnaire est complet : aucun sélecteur de langue n'est affiché tant qu'il n'y en a qu'une.
export const LOCALES = ["fr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";

const RTL = new Set(["ar", "he", "fa", "ur"]);

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function dir(locale: string): "ltr" | "rtl" {
  return RTL.has(locale) ? "rtl" : "ltr";
}
