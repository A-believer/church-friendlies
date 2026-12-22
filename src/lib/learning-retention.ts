import type { Difficulty } from "./questions";
import type { WeeklyLog } from "./weekly-quests";

export type Retention = {
  lastDay: string; streak: number; best: number; shields: number; shieldEarned: boolean;
  week: string; rounds: number; perfect: number; days: string[];
  weeklyLog?: WeeklyLog;
};
export const emptyRetention = (): Retention => ({
  lastDay: "", streak: 0, best: 0, shields: 0, shieldEarned: false,
  week: "", rounds: 0, perfect: 0, days: [],
});
const DAY = 86400000;
export function utcWeek(day: string) {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0, 10);
}
export function currentRetention(old: Retention, now: number): Retention {
  const day = new Date(now).toISOString().slice(0, 10);
  const gap = old.lastDay ? Math.round((Date.parse(day) - Date.parse(old.lastDay)) / DAY) : 0;
  const week = utcWeek(day);
  return { ...old, streak: gap > 2 || (gap === 2 && !old.shields) ? 0 : old.streak,
    ...(old.week !== week ? { week, rounds: 0, perfect: 0, days: [], weeklyLog: {} } : {}) };
}
export type LearningRound = {
  mode: "solo" | "battle"; daily?: boolean; won: boolean;
  answers: { correct: boolean; question: { difficulty: Difficulty } }[];
};
export function recordLearning(old: Retention, now: number, correct: number, round?: LearningRound): Retention {
  const day = new Date(now).toISOString().slice(0, 10);
  const next = currentRetention(old, now);
  if (round) {
    const log = { ...next.weeklyLog };
    const previous = log[day];
    const entry = previous ? { ...previous, levels: { ...previous.levels } } : {
      rounds: 0, correct: 0, perfect: 0, strong: 0, solo: 0, battle: 0, daily: 0, wins: 0,
      levels: {} as Partial<Record<Difficulty, number>>,
    };
    // Weekly participation requires at least one correct answer.
    if (correct > 0) {
      entry.rounds++;
      entry.correct += correct;
      entry.perfect += Number(correct === 5);
      entry.strong += Number(correct >= 4);
      entry.solo += Number(round.mode === "solo" && !round.daily);
      entry.battle += Number(round.mode === "battle");
      entry.daily += Number(Boolean(round.daily));
      entry.wins += Number(round.mode === "battle" && round.won);
      if (round.mode === "battle" && round.won) entry.win = 1;
      let run = 0, bestRun = 0;
      let advanced = 0;
      for (const answer of round.answers) {
        if (answer.correct) {
          const level = answer.question.difficulty;
          entry.levels[level] = (entry.levels[level] ?? 0) + 1;
          if (level === "apologist" || level === "hard" || level === "expert") advanced++;
          bestRun = Math.max(bestRun, ++run);
        } else {
          run = 0;
        }
      }
      entry.runs = (entry.runs ?? 0) + Number(bestRun >= 3);
      entry.advancedRounds = (entry.advancedRounds ?? 0) + Number(advanced >= 3);
      entry.advancedPerfect = (entry.advancedPerfect ?? 0) + Number(advanced >= 3 && correct === 5);
      log[day] = entry;
    }
    next.weeklyLog = log;
  }
  if (correct <= 0) return next;
  const gap = old.lastDay ? Math.round((Date.parse(day) - Date.parse(old.lastDay)) / DAY) : 0;
  if (gap < 0) return next;
  if (gap > 0 || !old.lastDay) {
    if (gap === 2 && next.shields > 0) next.shields--;
    next.streak++;
    next.lastDay = day;
    next.best = Math.max(next.best, next.streak);
    if (next.streak >= 7 && !next.shieldEarned) {
      next.shields = 1;
      next.shieldEarned = true;
    }
  }
  next.rounds++;
  if (correct === 5) next.perfect++;
  next.days = [...new Set([...next.days, day])];
  return next;
}
