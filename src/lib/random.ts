export function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

/** Mélange la bonne réponse et les leurres, et renvoie l'index de la bonne réponse. */
export function withChoices(answer: string, distractors: string[]) {
  const unique = [...new Set(distractors.filter((d) => d !== answer))].slice(0, 3);
  const choices = shuffle([answer, ...unique]);
  return { choices, answerIndex: choices.indexOf(answer) };
}
