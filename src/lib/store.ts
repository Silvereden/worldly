"use client";
import { useSyncExternalStore } from "react";
import { initialSkills } from "./skills";
import { uid } from "./random";
import type { AppState, Member } from "./types";

// Tout est stocké sur l'appareil (localStorage) : le jeu fonctionne sans compte et sans réseau.
// La synchronisation avec un compte parent (Supabase) viendra à l'étape 5.
const KEY = "worldly:v1";

const EMPTY: AppState = {
  version: 1,
  familyName: "",
  members: [],
  rewards: [],
  history: [],
  redemptions: [],
  theme: "system",
  speech: true,
};

let state: AppState | null = null;
const listeners = new Set<() => void>();

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = { ...EMPTY, ...JSON.parse(raw) } as AppState;
      // Nouvelles catégories ajoutées après la création des profils : on complète sans toucher aux niveaux existants.
      saved.members = saved.members.map((m) => ({ ...m, skills: { ...initialSkills(m.ageBand), ...m.skills } }));
      return saved;
    }
  } catch {
    // Données illisibles : on repart de zéro plutôt que de planter.
  }
  return EMPTY;
}

function getSnapshot() {
  if (!state) state = load();
  return state;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = load();
      fn();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAppState(): AppState | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

export function update(fn: (s: AppState) => AppState) {
  state = fn(getSnapshot());
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Stockage plein ou désactivé (navigation privée) : l'état reste en mémoire.
  }
  listeners.forEach((l) => l());
}

export function newMember(nickname: string, avatar: string, ageBand: number, isAdult: boolean): Member {
  return {
    id: uid(),
    nickname: nickname.trim(),
    avatar,
    isAdult,
    ageBand,
    skills: initialSkills(ageBand),
    points: 0,
    earned: 0,
    recent: [],
  };
}

export function resetAll() {
  update(() => EMPTY);
}

export const AVATARS = ["🦊", "🐼", "🐯", "🦉", "🐙", "🐢", "🦁", "🐸", "🐨", "🦄", "🐳", "🦜"];

export function applyTheme(theme: AppState["theme"]) {
  const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}
