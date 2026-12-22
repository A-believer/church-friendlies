import { firestore } from "./admin-firestore";
import { randomBytes } from "node:crypto";
import { comparePlayers, validWeek, weekId, weekStart, WEEK_MS, type SeasonPlayer } from "./weekly-season";

type Field = { stringValue?: string; integerValue?: string; timestampValue?: string; booleanValue?: boolean };
type Document = { name: string; fields: Record<string, Field>; updateTime?: string };
export type ChurchStanding = { key: string; name: string; points: number; games: number; wins: number; xp: number; best: SeasonPlayer | null };
export const GAME_MODES = ["daily", "solo", "battle"] as const;
export type GameMode = typeof GAME_MODES[number];
export type ModeLeaders = Record<GameMode, SeasonPlayer | null>;
export type WeeklyReport = { week: string; finalized: boolean; churches: ChurchStanding[]; overall: SeasonPlayer | null;
  modes: ModeLeaders;
  metrics: { games: number; battles: number; players: number; penalizedGames: number; deductions: number } };
const root = () => `projects/${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}/databases/(default)/documents`;
const str = (stringValue: string) => ({ stringValue });
const read = async (path: string): Promise<Document | null> => {
  try { return await firestore("/" + path) as Document; }
  catch (e) { if (e instanceof Error && e.message.includes("HTTP 404")) return null; throw e; }
};
const jsonDoc = (path: string, value: unknown) => ({ update: { name: `${root()}/${path}`, fields: { state: str(JSON.stringify(value)) } } });
async function commit(writes: object[]) {
  await firestore(":commit", { method: "POST", body: JSON.stringify({ writes }) });
}

export async function calculateWeek(week: string): Promise<WeeklyReport> {
  if (!validWeek(week) || week > weekId()) throw new Error("Invalid week.");
  const start = Date.parse(week + "T00:00:00Z");
  const end = start + WEEK_MS;
  const churches = new Map<string, ChurchStanding>();
  const players = new Map<string, SeasonPlayer>();
  const byChurch = new Map<string, Map<string, SeasonPlayer>>();
  const byMode = new Map<GameMode, Map<string, SeasonPlayer>>(GAME_MODES.map(mode => [mode, new Map()]));
  const metrics = { games: 0, battles: 0, players: 0, penalizedGames: 0, deductions: 0 };
  let cursor: { time: string; name: string } | null = null;
  do {
    const query = {
      from: [{ collectionId: "activities" }],
      where: { compositeFilter: { op: "AND", filters: [
        { fieldFilter: { field: { fieldPath: "createdAt" }, op: "GREATER_THAN_OR_EQUAL", value: { timestampValue: new Date(start).toISOString() } } },
        { fieldFilter: { field: { fieldPath: "createdAt" }, op: "LESS_THAN", value: { timestampValue: new Date(end).toISOString() } } },
      ] } },
      orderBy: [{ field: { fieldPath: "createdAt" }, direction: "ASCENDING" }, { field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
      limit: 300,
      ...(cursor ? { startAt: { values: [{ timestampValue: cursor.time }, { referenceValue: cursor.name }], before: false } } : {}),
    };
    // Finalization must see the latest committed entries at the Sunday boundary.
    const result = await firestore(":runQuery", { method: "POST", body: JSON.stringify({ structuredQuery: query }) }, true, false) as { document?: Document }[];
    const docs = result.flatMap(row => row.document ? [row.document] : []);
    for (const doc of docs) {
      const f = doc.fields;
      const version = Number(f.scoringVersion?.integerValue ?? 0);
      if (f.voided?.booleanValue || f.friendly?.booleanValue || ![2, 3, 4, 5, 6].includes(version)) continue;
      const key = f.denomKey?.stringValue, uid = f.uid?.stringValue;
      if (!key || !uid) continue;
      const weight = version === 3 ? ({ easy: 1, medium: 2, hard: 3, expert: 4 } as Record<string, number>)[f.level?.stringValue ?? ""] ?? 1 : 1;
      const earned = Number(f.points?.integerValue ?? 0) * weight;
      const points = earned + Number(f.rankingAdjustment?.integerValue ?? 0);
      const adjustment = Number(f.rankingAdjustment?.integerValue ?? 0);
      metrics.games++;
      if (f.mode?.stringValue === "battle") metrics.battles++;
      if (adjustment < 0) { metrics.penalizedGames++; metrics.deductions -= adjustment; }
      const wins = Number(Boolean(f.won?.booleanValue)), xp = Number(f.xp?.integerValue ?? 0);
      const church = churches.get(key) ?? { key, name: f.denomName?.stringValue ?? key, points: 0, games: 0, wins: 0, xp: 0, best: null };
      church.points += points; church.games++; church.wins += wins; church.xp += xp;
      churches.set(key, church);
      const add = (map: Map<string, SeasonPlayer>) => {
        const p = map.get(uid) ?? { uid, denomKey: key, points: 0, games: 0, wins: 0, xp: 0 };
        p.points += earned; p.games++; p.wins += wins; p.xp += xp;
        map.set(uid, p);
      };
      add(players);
      const group = byChurch.get(key) ?? new Map<string, SeasonPlayer>();
      add(group); byChurch.set(key, group);
      const mode = f.mode?.stringValue === "battle" ? "battle" : f.mode?.stringValue === "solo"
        ? (f.daily?.booleanValue ? "daily" : "solo") : null;
      if (mode) add(byMode.get(mode)!);
    }
    const last = docs.at(-1);
    cursor = docs.length === 300 && last?.fields.createdAt.timestampValue ? { time: last.fields.createdAt.timestampValue, name: last.name } : null;
  } while (cursor);
  for (const [key, church] of churches) church.best = [...(byChurch.get(key)?.values() ?? [])].sort(comparePlayers)[0] ?? null;
  const sorted = [...players.values()].sort(comparePlayers);
  const modes = Object.fromEntries(GAME_MODES.map(mode => [mode, [...byMode.get(mode)!.values()].sort(comparePlayers)[0] ?? null])) as ModeLeaders;
  metrics.players = players.size;
  return { week, finalized: false, metrics, modes, churches: [...churches.values()].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name) || a.key.localeCompare(b.key)),
    overall: sorted[0] ?? null };
}

export async function archivedWeek(week: string): Promise<WeeklyReport | null> {
  if (!validWeek(week)) throw new Error("Invalid week.");
  const doc = await read(`weeklyResults/${week}`);
  if (!doc) return null;
  const summary = JSON.parse(doc.fields.state.stringValue!) as Omit<WeeklyReport, "churches"> & { run: string };
  const churches: ChurchStanding[] = [];
  let token = "";
  do {
    const params = new URLSearchParams({ pageSize: "300" });
    if (token) params.set("pageToken", token);
    const page = await firestore(`/weeklyResults/${week}/runs/${summary.run}/churches?${params}`) as { documents?: Document[]; nextPageToken?: string };
    for (const item of page.documents ?? []) churches.push(JSON.parse(item.fields.state.stringValue!));
    token = page.nextPageToken ?? "";
  } while (token);
  churches.sort((a, b) => b.points - a.points || a.name.localeCompare(b.name) || a.key.localeCompare(b.key));
  let modes = summary.modes;
  if (!modes) {
    modes = (await calculateWeek(week)).modes;
    // Older snapshots predate mode awards. Preserve the first backfill.
    if (doc.updateTime) {
      try {
        await commit([{ ...jsonDoc(`weeklyResults/${week}`, { ...summary, modes }), currentDocument: { updateTime: doc.updateTime } }]);
      } catch { /* Another finalizer may have updated the snapshot. */ }
    }
  }
  return { week: summary.week, overall: summary.overall, modes, metrics: summary.metrics, churches, finalized: true };
}

export async function finalizeWeek(week: string): Promise<WeeklyReport> {
  if (!validWeek(week) || Date.parse(week) + WEEK_MS > weekStart()) throw new Error("Only completed weeks can be finalized.");
  const existing = await archivedWeek(week);
  if (existing) return existing;
  const report = await calculateWeek(week);
  const path = `weeklyResults/${week}`;
  // Publish the completed run atomically. Concurrent finalizers cannot mix rows.
  const run = randomBytes(12).toString("hex");
  const writes = report.churches.map(c => jsonDoc(`${path}/runs/${run}/churches/${c.key}`, c));
  for (let i = 0; i < writes.length; i += 400) await commit(writes.slice(i, i + 400));
  const summary = { week: report.week, finalized: true, overall: report.overall, modes: report.modes, metrics: report.metrics, run };
  try { await commit([{ ...jsonDoc(path, { ...summary, finalized: true }), currentDocument: { exists: false } }]); }
  catch (e) { const saved = await archivedWeek(week); if (saved) return saved; throw e; }
  return { ...report, finalized: true };
}

export async function weeklyReport(week = weekId()) {
  if (!validWeek(week) || week > weekId()) throw new Error("Invalid week.");
  const live = week === weekId();
  const key = `${week}:${live ? "live" : "closed"}`;
  const cached = reports.get(key);
  if (cached && cached.expires > Date.now()) return cached.work;
  const work = live ? calculateWeek(week) : finalizeWeek(week);
  if (reports.size >= 16) reports.delete(reports.keys().next().value!);
  reports.set(key, { work, expires: Date.now() + 30_000 });
  try { return await work; } catch (e) { if (reports.get(key)?.work === work) reports.delete(key); throw e; }
}

// Game writes should not invalidate this short-lived reporting cache.
const reports = new Map<string, { work: Promise<WeeklyReport>; expires: number }>();

export async function playerNames(report: WeeklyReport) {
  const ids = [...new Set([...report.churches.flatMap(c => c.best ? [c.best.uid] : []),
    ...Object.values(report.modes).flatMap(p => p ? [p.uid] : []), ...(report.overall ? [report.overall.uid] : [])])];
  const names: Record<string, string> = {};
  for (let i = 0; i < ids.length; i += 100) {
    const batch = ids.slice(i, i + 100);
    const result = await firestore(":batchGet", { method: "POST", body: JSON.stringify({
      documents: batch.map(uid => `${root()}/players/${uid}`),
    }) }, false) as { found?: Document }[];
    for (const row of result) if (row.found) {
      const uid = row.found.name.split("/").at(-1)!;
      names[uid] = row.found.fields.displayName?.stringValue || uid;
    }
  }
  return names;
}
