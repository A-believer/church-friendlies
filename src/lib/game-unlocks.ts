import { xpProgress } from "./player-xp";
import type { Difficulty } from "./questions";

export const DIFFICULTY_UNLOCK: Record<Difficulty, number> = { easy: 1, medium: 1, apologist: 2, hard: 3, expert: 5 };
export function canPlayDifficulty(difficulty: Difficulty, xp: number) {
  return xpProgress(xp).level >= DIFFICULTY_UNLOCK[difficulty];
}
