"use client";
import { useSyncExternalStore } from "react";

// Préférences et favoris de l'espace « Moi », stockés sur l'appareil (pas de compte pour l'instant).
const KEY = "worldly:prefs:v1";

export type Favorite = { type: "country" | "leader"; id: string; label: string; href: string; addedAt: string };
type Prefs = { favorites: Favorite[] };
const EMPTY: Prefs = { favorites: [] };

let state: Prefs | null = null;
const listeners = new Set<() => void>();

function load(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...EMPTY, ...JSON.parse(raw) };
  } catch {}
  return EMPTY;
}
const snapshot = () => (state ??= load());

export function usePrefs(): Prefs | null {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    snapshot,
    () => null,
  );
}

function save(next: Prefs) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

export function toggleFavorite(f: Omit<Favorite, "addedAt">) {
  const p = snapshot();
  const exists = p.favorites.some((x) => x.type === f.type && x.id === f.id);
  save({
    ...p,
    favorites: exists ? p.favorites.filter((x) => !(x.type === f.type && x.id === f.id)) : [{ ...f, addedAt: new Date().toISOString() }, ...p.favorites],
  });
}

export function clearPrefs() {
  save(EMPTY);
}
