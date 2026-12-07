// Traduction de l'interface : le texte français sert de clé, chaque langue a son fichier messages/<langue>.json.
// Une phrase absente d'un fichier s'affiche en français (repérable par scripts/i18n-check.mjs).
import type { Locale } from "./config";
import ar from "./messages/ar.json";
import en from "./messages/en.json";
import es from "./messages/es.json";
import ru from "./messages/ru.json";
import zh from "./messages/zh.json";

export type Messages = Record<string, string>;
const ALL: Record<Exclude<Locale, "fr">, Messages> = { en, es, ar, zh, ru };

export function messagesFor(lang: Locale): Messages {
  return lang === "fr" ? {} : ALL[lang];
}

export type T = (text: string, vars?: Record<string, string | number>) => string;

export function makeT(messages: Messages): T {
  return (text, vars) => {
    let out = messages[text] ?? text;
    if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
    return out;
  };
}

export const getT = (lang: Locale): T => makeT(messagesFor(lang));
