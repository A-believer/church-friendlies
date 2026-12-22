export const MAX_PLAYER_LEVEL = 100;
// Each level costs 100 XP plus 10 XP for each level already gained.
export function xpForLevel(level: number) {
  const n = Math.min(MAX_PLAYER_LEVEL, Math.max(1, Math.floor(level))) - 1;
  return 5 * n * n + 95 * n;
}
export function xpProgress(total: number) {
  const xp = Math.max(0, Math.floor(Number.isFinite(total) ? total : 0));
  let low = 1, high = MAX_PLAYER_LEVEL;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (xpForLevel(mid) <= xp) low = mid;
    else high = mid - 1;
  }
  const level = low;
  const start = xpForLevel(level);
  const next = level === MAX_PLAYER_LEVEL ? start : xpForLevel(level + 1);
  const maxed = level === MAX_PLAYER_LEVEL;
  return { xp, level, start, next, maxed, fraction: maxed ? 1 : (xp - start) / (next - start) };
}
export function roundXp(weight: number, correct: number, daily = false) {
  if (correct <= 0) return 0;
  return 20 + correct * (10 + 5 * (weight - 1)) + (correct === 5 ? 25 : 0) + (daily ? 15 : 0);
}

// Daily points are the sum of the individual question weights.
export function dailyRoundXp(correct: number, points: number) {
  if (correct <= 0) return 0;
  return 20 + correct * 10 + 5 * (points - correct) + (correct === 5 ? 25 : 0) + 15;
}
