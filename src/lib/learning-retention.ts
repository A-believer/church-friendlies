export type Retention = {
  lastDay: string; streak: number; best: number; shields: number; shieldEarned: boolean;
  week: string; rounds: number; perfect: number; days: string[];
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
    ...(old.week !== week ? { week, rounds: 0, perfect: 0, days: [] } : {}) };
}
export function recordLearning(old: Retention, now: number, correct: number): Retention {
  const day = new Date(now).toISOString().slice(0, 10);
  const next = currentRetention(old, now);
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
export const quests = [
  { key: "rounds", title: "Complete 3 learning rounds", goal: 3 },
  { key: "days", title: "Learn on 3 different days", goal: 3 },
  { key: "perfect", title: "Get 5/5 in one round", goal: 1 },
] as const;
