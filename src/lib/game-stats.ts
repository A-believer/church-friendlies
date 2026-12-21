export type GameStatRow = {
  uid: string;
  mode: "solo" | "battle";
  points: number;
  scoringVersion: number;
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
  let sum = 0, scored = 0;
  for (const row of rows) {
    const bucket = buckets.get(row.createdAt.slice(0, 10));
    if (!bucket || row.voided || (row.mode !== "solo" && row.mode !== "battle")) continue;
    bucket[row.mode]++;
    if (row.uid) { bucket.players.add(row.uid); players.add(row.uid); }
    // Older games used weighted scoring and are excluded from averages.
    if (row.scoringVersion === 2 && Number.isFinite(row.points)) {
      bucket.sum += row.points; bucket.scored++; sum += row.points; scored++;
    }
  }
  return {
    allTime, activePlayers: players.size, averageScore: scored ? sum / scored : null, partial,
    updatedAt: now.toISOString(),
    days: days.map((day) => {
      const b = buckets.get(day)!;
      return { day, solo: b.solo, battle: b.battle, players: b.players.size, averageScore: b.scored ? b.sum / b.scored : null };
    }),
  };
}
