"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Locale } from "./config";
import { makeT, type Messages, type T } from "./t";

const Ctx = createContext<{ lang: Locale; t: T }>({ lang: "fr", t: (s) => s });

/** Donne aux composants « client » la langue courante et ses traductions (seulement celles de cette langue). */
export function I18nProvider({ lang, messages, children }: { lang: Locale; messages: Messages; children: ReactNode }) {
  const value = useMemo(() => ({ lang, t: makeT(messages) }), [lang, messages]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
