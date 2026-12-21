export type Difficulty = "easy" | "medium" | "hard" | "expert";
export interface Question { id: string; difficulty: Difficulty; question: string; options: [string, string, string, string]; reference: string }
/** Seconds allowed per question. */
export const TIME_LIMIT: Record<Difficulty, number> = {
  easy: 15,
  medium: 12,
  hard: 10,
  expert: 8,
};

export const QUESTIONS_PER_GAME = 5;

export const LEVELS: Difficulty[] = ["easy", "medium", "hard", "expert"];
export const LEVEL_INFO: Record<Difficulty, { name: string; description: string; weight: number }> = {
  easy: { name: "Beginner", description: "Familiar Bible stories and foundations", weight: 1 },
  medium: { name: "Enthusiast", description: "Recall stories, people and places", weight: 2 },
  hard: { name: "Theologian", description: "Story details and connections with less time", weight: 3 },
  expert: { name: "Elder", description: "Faster rounds on people, events and teachings", weight: 4 },
};

export function shuffledOptions(q: Question, seed: string): string[] {
  let h = 0;
  for (const c of seed + q.id) h = (Math.imul(31, h) + c.charCodeAt(0)) | 0;
  const rand = () => {
    h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) | 0;
    return ((h >>> 0) % 10000) / 10000;
  };
  const a = [...q.options];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function scoreAnswer(correct: boolean, level: Difficulty = "easy"): number {
  return correct ? LEVEL_INFO[level].weight : 0;
}
