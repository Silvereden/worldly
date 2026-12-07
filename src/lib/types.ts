export const CATEGORIES = ["capitals", "flags", "math", "sciences", "culture", "leaders", "animals", "politics"] as const;
// Révisions du bac (spécialités et épreuves communes) : jouables à part, hors partie de découverte.
export const BAC_CATEGORIES = ["bac-math", "bac-pc", "bac-svt", "bac-nsi", "bac-ses", "bac-hggsp", "bac-philo", "bac-francais"] as const;
export const ALL_CATEGORIES = [...CATEGORIES, ...BAC_CATEGORIES] as const;
export type GeneralCategory = (typeof CATEGORIES)[number];
export type BacCategory = (typeof BAC_CATEGORIES)[number];
export type Category = GeneralCategory | BacCategory;
export const isBac = (c: Category): c is BacCategory => c.startsWith("bac-");

export const CATEGORY_INFO: Record<Category, { label: string; emoji: string; color: string }> = {
  "bac-math": { label: "Maths (bac)", emoji: "📐", color: "var(--c-math)" },
  "bac-pc": { label: "Physique-chimie", emoji: "⚗️", color: "var(--c-sciences)" },
  "bac-svt": { label: "SVT", emoji: "🧬", color: "var(--c-animals)" },
  "bac-nsi": { label: "NSI", emoji: "💻", color: "var(--c-capitals)" },
  "bac-ses": { label: "SES", emoji: "📈", color: "var(--c-culture)" },
  "bac-hggsp": { label: "HGGSP", emoji: "🗺️", color: "var(--c-leaders)" },
  "bac-philo": { label: "Philosophie", emoji: "🦉", color: "var(--c-politics)" },
  "bac-francais": { label: "Français", emoji: "✒️", color: "var(--c-flags)" },
  capitals: { label: "Capitales", emoji: "🌍", color: "var(--c-capitals)" },
  flags: { label: "Drapeaux", emoji: "🚩", color: "var(--c-flags)" },
  math: { label: "Maths", emoji: "➕", color: "var(--c-math)" },
  sciences: { label: "Sciences", emoji: "🔬", color: "var(--c-sciences)" },
  culture: { label: "Culture générale", emoji: "📚", color: "var(--c-culture)" },
  leaders: { label: "Dirigeants", emoji: "🏛️", color: "var(--c-leaders)" },
  animals: { label: "Animaux", emoji: "🦁", color: "var(--c-animals)" },
  politics: { label: "Politique", emoji: "⚖️", color: "var(--c-politics)" },
};

export const LEVELS = [
  { level: 1, name: "Petit explorateur", ages: "6-8 ans" },
  { level: 2, name: "Explorateur", ages: "9-11 ans" },
  { level: 3, name: "Aventurier", ages: "12-14 ans" },
  { level: 4, name: "Expert", ages: "15-17 ans" },
  { level: 5, name: "Maître", ages: "Adultes" },
] as const;

export function levelName(level: number) {
  return LEVELS[Math.min(5, Math.max(1, level)) - 1].name;
}

export type Skill = {
  rating: number; // note continue de 0 à 499
  level: number; // 1 à 5, dérivé de la note
  parentSet: boolean;
  placed: boolean;
  answers: number;
  best: number; // meilleur niveau atteint, y compris le point de départ (sert au bonus de niveau)
  earnedBest: number; // meilleur niveau atteint en jouant (sert aux badges ; 0 au départ)
};

export type Member = {
  id: string;
  nickname: string;
  avatar: string;
  isAdult: boolean;
  ageBand: number; // 1 à 5, sert de point de départ
  skills: Record<Category, Skill>;
  points: number; // points disponibles (diminuent quand on utilise une récompense)
  earned: number; // total gagné depuis le début (alimente le trésor de famille)
  recent: string[]; // questions vues récemment, pour éviter les répétitions
};

export type Reward = { id: string; label: string; cost: number };

export type GameRecord = {
  id: string;
  date: string;
  mode: "turns" | "placement";
  players: { memberId: string; points: number; correct: number; total: number }[];
};

export type AppState = {
  version: 1;
  familyName: string;
  members: Member[];
  rewards: Reward[];
  history: GameRecord[];
  redemptions: { id: string; date: string; memberId: string; rewardLabel: string; cost: number }[];
  theme: "system" | "light" | "dark";
  speech: boolean; // lecture vocale des questions
};

export type Question = {
  ref: string;
  category: Category;
  level: number;
  prompt: string;
  subject?: string; // mot affiché en grand (nom du pays, calcul…)
  flagIso?: string;
  image?: string; // photo à afficher (Wikimedia Commons), si la question en a une
  notion?: string; // partie du programme (questions du bac)
  choices: string[];
  answerIndex: number;
  explanation: string;
  source?: { label: string; url: string };
};
