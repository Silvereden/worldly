"use client";
import Link from "next/link";
import { useState } from "react";
import { clearPrefs, toggleFavorite, usePrefs } from "@/lib/prefs";
import { applyTheme, update, useAppState } from "@/lib/store";
import type { AppState } from "@/lib/types";

const SOURCES = [
  ["Wikipédia (CC BY-SA 4.0)", "Le savais-tu, Ce jour-là, présentations des pays et parcours des dirigeants", "https://fr.wikipedia.org"],
  ["Wikidata (CC0)", "Capitales, langues, monnaies, régimes, dirigeants actuels", "https://www.wikidata.org"],
  ["Banque mondiale (CC BY 4.0)", "Population, PIB, PIB par habitant, espérance de vie", "https://donnees.banquemondiale.org"],
  ["Wikimedia Commons", "Photographies des dirigeants (auteur et licence affichés sur chaque fiche)", "https://commons.wikimedia.org"],
  ["flag-icons (MIT)", "Drapeaux", "https://github.com/lipis/flag-icons"],
] as const;

export function MePanel({ lang }: { lang: string }) {
  const prefs = usePrefs();
  const app = useAppState();
  const [confirm, setConfirm] = useState(false);

  function setTheme(theme: AppState["theme"]) {
    update((s) => ({ ...s, theme }));
    applyTheme(theme);
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Favoris</h2>
        {!prefs ? null : prefs.favorites.length === 0 ? (
          <p className="rounded-3xl border border-line bg-surface p-5 text-sm text-muted">
            Aucun favori pour l&apos;instant. Ajoutez un pays ou un dirigeant avec le bouton ♡ sur sa fiche.{" "}
            <Link href={`/${lang}/explorer`} className="font-medium text-accent">Explorer</Link>
          </p>
        ) : (
          <ul className="space-y-2">
            {prefs.favorites.map((f) => (
              <li key={f.type + f.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
                <span className="text-xs text-muted">{f.type === "country" ? "Pays" : "Dirigeant"}</span>
                <Link href={f.href} className="flex-1 truncate font-semibold hover:text-accent">{f.label}</Link>
                <button type="button" onClick={() => toggleFavorite(f)} className="min-h-10 rounded-xl px-3 text-sm text-muted hover:bg-surface-2" aria-label={`Retirer ${f.label} des favoris`}>
                  Retirer
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Affichage</h2>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Thème">
          {([["system", "Auto"], ["light", "Clair"], ["dark", "Sombre"]] as const).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={app?.theme === v} onClick={() => setTheme(v)} className={`min-h-11 rounded-2xl border text-sm font-medium ${app?.theme === v ? "border-accent bg-accent/10" : "border-line bg-surface"}`}>
              {l}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">D&apos;où viennent les informations ?</h2>
        <ul className="divide-y divide-line rounded-3xl border border-line bg-surface px-5">
          {SOURCES.map(([name, what, url]) => (
            <li key={name} className="py-3">
              <a href={url} target="_blank" rel="noreferrer" className="font-semibold underline decoration-line underline-offset-2 hover:text-accent">{name}</a>
              <p className="text-sm text-muted">{what}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Données de cet appareil</h2>
        {confirm ? (
          <div className="rounded-3xl bg-bad-bg p-4">
            <p className="text-sm font-medium text-bad">Effacer vos favoris de cet appareil ? Le jeu en famille n&apos;est pas concerné (il a son propre bouton dans Jouer › Famille).</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => { clearPrefs(); setConfirm(false); }} className="min-h-11 flex-1 rounded-2xl bg-bad px-4 font-semibold text-white">Effacer</button>
              <button type="button" onClick={() => setConfirm(false)} className="min-h-11 flex-1 rounded-2xl border border-line bg-surface px-4 font-semibold">Annuler</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirm(true)} className="min-h-11 rounded-2xl px-4 text-sm font-semibold text-bad hover:bg-bad-bg">Effacer mes favoris</button>
        )}
      </section>
    </div>
  );
}
