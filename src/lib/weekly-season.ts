export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
export const SEASON_START = Date.parse("2026-12-20T00:00:00Z");

// Seasons begin at Sunday 00:00 UTC.
export function weekStart(at: number = Date.now()) {
  const date = new Date(at);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - date.getUTCDay() * 86_400_000;
}
export function weekId(at: number = Date.now()) {
  return new Date(weekStart(at)).toISOString().slice(0, 10);
}
export function validWeek(id: string) {
  const at = Date.parse(id + "T00:00:00Z");
  return /^\d{4}-\d{2}-\d{2}$/.test(id) && Number.isFinite(at) && weekId(at) === id;
}

export function seasonWeekNumber(id: string) {
  if (!validWeek(id) || Date.parse(id + "T00:00:00Z") < SEASON_START) return null;
  return Math.floor((Date.parse(id + "T00:00:00Z") - SEASON_START) / WEEK_MS) + 1;
}

// Count only question positions missed by both players.
export function sharedMissAdjustment(sameChurch: boolean, answers: { correct: boolean }[], opponent: { correct: boolean }[], weight: number) {
  if (!sameChurch) return 0;
  const misses = answers.filter((a, i) => !a.correct && opponent[i] && !opponent[i].correct).length;
  return -misses * weight;
}

export type SeasonPlayer = { uid: string; denomKey: string; points: number; games: number; wins: number; xp: number };
export function comparePlayers(a: SeasonPlayer, b: SeasonPlayer) {
  return b.points - a.points || b.wins - a.wins || b.games - a.games || b.xp - a.xp || a.uid.localeCompare(b.uid);
}
