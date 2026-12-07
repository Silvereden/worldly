"use client";
import { useI18n } from "@/i18n/I18nProvider";
import { toggleFavorite, usePrefs, type Favorite } from "@/lib/prefs";

export function FavoriteButton(props: Omit<Favorite, "addedAt">) {
  const prefs = usePrefs();
  const { t } = useI18n();
  const on = !!prefs?.favorites.some((f) => f.type === props.type && f.id === props.id);
  return (
    <button
      type="button"
      onClick={() => toggleFavorite(props)}
      aria-pressed={on}
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition ${on ? "border-accent bg-accent/10 text-accent" : "border-line bg-surface"}`}
    >
      <span aria-hidden>{on ? "♥" : "♡"}</span> {t(on ? "Dans vos favoris" : "Ajouter aux favoris")}
    </button>
  );
}
