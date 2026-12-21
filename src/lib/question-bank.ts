import { QUESTIONS, QUESTIONS_PER_GAME, LEVELS, type Difficulty, type Question } from "./questions";

export type ManagedQuestion = Question & { deleted: boolean; revision: string; source: "built-in" | "custom" };

export function validQuestion(value: unknown): value is Question {
  if (!value || typeof value !== "object") return false;
  const q = value as Question;
  const clean = (s: unknown, max: number) => typeof s === "string" && s.trim().length > 0 && s.trim().length <= max;
  return typeof q.id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(q.id)
    && LEVELS.includes(q.difficulty) && clean(q.question, 500) && clean(q.reference, 160)
    && Array.isArray(q.options) && q.options.length === 4 && q.options.every(o => clean(o, 200))
    && new Set(q.options.map(o => o.trim().toLocaleLowerCase())).size === 4;
}

export function mergeQuestionBank(overrides: ManagedQuestion[]): ManagedQuestion[] {
  const bank = new Map<string, ManagedQuestion>(QUESTIONS.map(q => [q.id, { ...q, deleted: false, revision: "", source: "built-in" }]));
  for (const q of overrides) bank.set(q.id, q);
  return [...bank.values()];
}

export function selectQuestions(bank: Question[], level: Difficulty): Question[] {
  const items = bank.filter(q => q.difficulty === level);
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  if (items.length < QUESTIONS_PER_GAME) throw new Error("This level needs at least five active questions.");
  return items.slice(0, QUESTIONS_PER_GAME);
}

export async function loadQuestionBank(): Promise<Question[]> {
  const response = await fetch("/api/questions", { cache: "no-store" });
  const data = await response.json();
  if (!response.ok || !Array.isArray(data.questions) || !data.questions.every(validQuestion)) {
    throw new Error(data.error || "Could not load questions. Please try again.");
  }
  return data.questions;
}
