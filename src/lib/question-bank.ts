import { randomInt } from "node:crypto";
import { LEVELS, QUESTIONS_PER_GAME, type Difficulty, type Question } from "./questions";

export type ManagedQuestion = Question & { deleted: boolean; revision: string; source: "built-in" | "custom" };
export function selectQuestions(bank: Question[], level: Difficulty): Question[] {
  const items = bank.filter(q => q.difficulty === level);
  if (items.length < QUESTIONS_PER_GAME) throw new Error("This level needs at least five active questions.");
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items.slice(0, QUESTIONS_PER_GAME);
}
export function validQuestion(value: unknown): value is Question {
  if (!value || typeof value !== "object") return false;
  const q = value as Question;
  const clean = (s: unknown, max: number) => typeof s === "string" && s.trim().length > 0 && s.trim().length <= max;
  return typeof q.id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(q.id)
    && LEVELS.includes(q.difficulty) && clean(q.question, 500) && clean(q.reference, 160)
    && (q.explanation === undefined || typeof q.explanation === "string" && q.explanation.length <= 800)
    && Array.isArray(q.options) && q.options.length === 4 && q.options.every(o => clean(o, 200))
    && new Set(q.options.map(o => o.trim().toLocaleLowerCase())).size === 4;
}
