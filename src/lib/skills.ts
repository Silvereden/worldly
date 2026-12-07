import { ALL_CATEGORIES, type Category, type Skill } from "./types";

// Chaque niveau couvre 100 points de note : niveau 1 = 0-99, … niveau 5 = 400-499.
export const MAX_RATING = 499;

export function levelFromRating(rating: number) {
  return Math.min(5, Math.max(1, Math.floor(rating / 100) + 1));
}

export function ratingForLevel(level: number) {
  return (Math.min(5, Math.max(1, level)) - 1) * 100 + 50;
}

export function initialSkills(ageBand: number): Record<Category, Skill> {
  const rating = ratingForLevel(ageBand);
  return Object.fromEntries(
    ALL_CATEGORIES.map((c) => [
      c,
      { rating, level: levelFromRating(rating), parentSet: false, placed: false, answers: 0, best: levelFromRating(rating), earnedBest: 0 },
    ]),
  ) as Record<Category, Skill>;
}

/**
 * Met à jour la note après une réponse (logique de type Elo).
 * Probabilité attendue de réussir : 50 % à son niveau, moins au-dessus.
 * Bonne réponse : la note monte d'autant plus que la question était difficile.
 * Mauvaise réponse : elle baisse d'autant plus que la question était facile.
 */
export function updateSkill(skill: Skill, questionLevel: number, correct: boolean, placement: boolean): Skill {
  const k = placement ? 110 : 60;
  const expected = 1 / (1 + Math.pow(10, (ratingForLevel(questionLevel) - skill.rating) / 120));
  const delta = correct ? k * (1 - expected) : -k * expected;
  const rating = Math.min(MAX_RATING, Math.max(0, skill.rating + delta));
  const level = levelFromRating(rating);
  return {
    ...skill,
    rating,
    level,
    answers: skill.answers + 1,
    best: Math.max(skill.best, level),
    // Un badge se gagne en montant de niveau en jouant, pas grâce au point de départ.
    earnedBest: level > skill.level ? Math.max(skill.earnedBest ?? 0, level) : (skill.earnedBest ?? 0),
  };
}

export function setSkillLevel(skill: Skill, level: number): Skill {
  const rating = ratingForLevel(level);
  return { ...skill, rating, level, parentSet: true, best: Math.max(skill.best, level) };
}
