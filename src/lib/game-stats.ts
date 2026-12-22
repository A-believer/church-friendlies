import { LEVELS, LEVEL_INFO } from "./questions";

export type GameStatRow = {
  uid: string;
  mode: "solo" | "battle";
  points: number;
  scoringVersion: number;
  level?: string;
  mixedDaily?: boolean;
  correctCount?: number;
  voided: boolean;
  createdAt: string;
};

export type GameDay = {
  day: string;
  solo: number;
  battle: number;
  players: number;
  averageScore: number | null;
};

export type GameReport = {
  allTime: number;
  levels: { level: string; games: number; averagePoints: number | null }[];
  days: GameDay[];
  activePlayers: number;
  averageScore: number | null;
  partial: boolean;
  updatedAt: string;
};

export function reportDays(now: Date): string[] {
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: 7 }, (_, i) => new Date(midnight - (6 - i) * 86_400_000).toISOString().slice(0, 10));
}

export function summarizeGames(rows: GameStatRow[], now: Date, allTime: number, partial: boolean): GameReport {
  const days = reportDays(now);
  const buckets = new Map(days.map((day) => [day, { solo: 0, battle: 0, players: new Set<string>(), sum: 0, scored: 0 }]));
  const players = new Set<string>();
  const levels = LEVELS.map(level => ({ level, games: 0, points: 0 }));
  let sum = 0, scored = 0;
  for (const row of rows) {
    const bucket = buckets.get(row.createdAt.slice(0, 10));
    if (!bucket || row.voided || (row.mode !== "solo" && row.mode !== "battle")) continue;
    bucket[row.mode]++;
    if (row.uid) { bucket.players.add(row.uid); players.add(row.uid); }
    const level = levels.find(l => l.level === row.level);
    if (level && !row.mixedDaily && row.scoringVersion >= 3 && Number.isFinite(row.points)) {
      level.games++; level.points += row.points;
    }
    if (row.scoringVersion >= 2 && Number.isFinite(row.points) && (!row.mixedDaily || (row.correctCount ?? -1) >= 0)) {
      const weight = row.scoringVersion >= 6 && level ? LEVEL_INFO[level.level as keyof typeof LEVEL_INFO].weight
        : row.scoringVersion >= 4 && level
          ? (({ easy: 1, medium: 2, hard: 3, expert: row.scoringVersion === 4 ? 5 : 4 } as Record<string, number>)[level.level] ?? 1) : 1;
      const correct = row.mixedDaily && typeof row.correctCount === "number" ? row.correctCount : row.points / weight;
      bucket.sum += correct; bucket.scored++; sum += correct; scored++;
    }
  }
  return {
    levels: levels.map(l => ({ level: l.level, games: l.games, averagePoints: l.games ? l.points / l.games : null })),
    allTime, activePlayers: players.size, averageScore: scored ? sum / scored : null, partial,
    updatedAt: now.toISOString(),
    days: days.map((day) => {
      const b = buckets.get(day)!;
      return { day, solo: b.solo, battle: b.battle, players: b.players.size, averageScore: b.scored ? b.sum / b.scored : null };
    }),
  };
}

