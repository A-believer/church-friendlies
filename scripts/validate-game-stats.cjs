const assert = require("node:assert/strict");
const { loadProjectModule } = require("./load-project-module.cjs");
const { reportDays, summarizeGames } = loadProjectModule("src/lib/game-stats.ts");
const now = new Date("2024-03-01T00:30:00Z");
assert.deepEqual(reportDays(now), ["2024-02-24", "2024-02-25", "2024-02-26", "2024-02-27", "2024-02-28", "2024-02-29", "2024-03-01"]);
const base = { uid: "a", mode: "solo", points: 4, scoringVersion: 2, voided: false, createdAt: "2024-03-01T00:10:00Z" };
const report = summarizeGames([
  base,
  { ...base, mode: "battle", points: 2 },
  { ...base, uid: "b", scoringVersion: 1, points: 950, createdAt: "2024-02-29T23:00:00Z" },
  { ...base, uid: "c", voided: true },
  { ...base, uid: "d", createdAt: "2024-02-23T23:59:59Z" },
  { ...base, mode: "unknown" },
], now, 90, true);
assert.equal(report.allTime, 90);
assert.equal(report.activePlayers, 2);
assert.equal(report.averageScore, 3);
assert.equal(report.partial, true);
assert.deepEqual(report.days.at(-1), { day: "2024-03-01", solo: 1, battle: 1, players: 1, averageScore: 3 });
assert.equal(report.days.at(-2).averageScore, null);
assert.equal(summarizeGames([], now, 0, false).averageScore, null);
const weighted = summarizeGames([
  { ...base, level: "apologist", scoringVersion: 6, points: 12 },
  { ...base, level: "hard", scoringVersion: 6, points: 16 },
  { ...base, level: "expert", scoringVersion: 6, points: 20 },
  { ...base, level: "expert", scoringVersion: 5, points: 16 },
], now, 4, false);
assert.equal(weighted.averageScore, 4);
console.log("Game stats validation passed.");
