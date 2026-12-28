export type Difficulty = "easy" | "medium" | "apologist" | "hard" | "expert";
export interface Question { id: string; difficulty: Difficulty; question: string; options: [string, string, string, string]; reference: string; explanation?: string }
/** Seconds allowed per question. */
export const TIME_LIMIT: Record<Difficulty, number> = {
  easy: 15,
  medium: 12,
  apologist: 20,
  hard: 25,
  expert: 30,
};

export const QUESTIONS_PER_GAME = 5;

export const LEVELS: Difficulty[] = ["easy", "medium", "apologist", "hard", "expert"];
export const LEVEL_INFO: Record<Difficulty, { name: string; description: string; weight: number }> = {
  easy: { name: "Beginner", description: "Familiar Bible stories and foundations", weight: 1 },
  medium: { name: "Enthusiast", description: "Recall stories, people and places", weight: 2 },
  apologist: { name: "Apologist", description: "Connect passages and explain biblical arguments", weight: 3 },
  hard: { name: "Theologian", description: "Trace complex arguments and scriptural parallels", weight: 4 },
  expert: { name: "Elder", description: "Integrate precise details across biblical passages", weight: 5 },
};

export function scoreAnswer(correct: boolean, level: Difficulty = "easy"): number {
  return correct ? LEVEL_INFO[level].weight : 0;
}
