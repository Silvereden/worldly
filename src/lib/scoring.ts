// Règles de points (voir docs/CONCEPTION.md §2.1).
export const POINTS = {
  correct: 10, // bonne réponse à son niveau : identique pour tout le monde
  bonusCorrect: 20, // Question bonus (un niveau au-dessus) réussie : points doublés
  streak: 5, // à partir de la 3e bonne réponse d'affilée
  levelUp: 30, // passage à un niveau jamais atteint dans un domaine
};

export function answerPoints(correct: boolean, bonus: boolean, streak: number) {
  if (!correct) return 0;
  return (bonus ? POINTS.bonusCorrect : POINTS.correct) + (streak >= 3 ? POINTS.streak : 0);
}
