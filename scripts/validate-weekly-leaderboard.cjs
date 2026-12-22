const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const crypto = require("node:crypto");
function load(path, deps = {}) {
  const js = ts.transpile(fs.readFileSync(path, "utf8"), { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 });
  const exports = {};
  new Function("exports", "require", js)(exports, name => name === "node:crypto" ? crypto : deps[name]);
  return exports;
}
const season = load("src/lib/weekly-season.ts");
process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "test";
const root = "projects/test/databases/(default)/documents/";
const stored = new Map();
const week = season.weekId(Date.now() - season.WEEK_MS);
const time = week + "T12:00:00.000Z";
const str = stringValue => ({ stringValue });
const int = n => ({ integerValue: String(n) });
const activities = Array.from({ length: 301 }, (_, i) => ({
  name: root + "activities/" + String(i).padStart(4, "0"),
  fields: { createdAt: { timestampValue: time }, uid: str(i ? "a" : "b"), denomKey: str(i ? "one" : "two"),
    denomName: str(i ? "One" : "Two"), points: int(i ? 2 : 4), xp: int(10), scoringVersion: int(5),
    mode: str("battle"), won: { booleanValue: i === 0 }, voided: { booleanValue: false },
    rankingAdjustment: int(i === 0 ? -2 : 0) },
}));
activities.push({ name: root + "activities/9999", fields: { ...activities[0].fields, voided: { booleanValue: true } } });
activities[1].fields = { ...activities[1].fields, uid: str("daily-player"), mode: str("solo"), daily: { booleanValue: true } };
activities[2].fields = { ...activities[2].fields, uid: str("solo-player"), mode: str("solo") };
async function firestore(path, init) {
  if (path === ":runQuery") {
    const query = JSON.parse(init.body).structuredQuery;
    const cursor = query.startAt?.values?.[1]?.referenceValue;
    const start = cursor ? activities.findIndex(d => d.name === cursor) + 1 : 0;
    return activities.slice(start, start + query.limit).map(document => ({ document }));
  }
  if (path === ":commit") {
    const { writes } = JSON.parse(init.body);
    for (const w of writes) if (w.currentDocument?.exists === false && stored.has(w.update.name)) throw Error("Conflict");
    for (const w of writes) stored.set(w.update.name, w.update);
    return {};
  }
  if (path.includes("?")) {
    const prefix = root + path.slice(1).split("?")[0] + "/";
    return { documents: [...stored.values()].filter(d => d.name.startsWith(prefix)) };
  }
  const doc = stored.get(root + path.slice(1));
  if (!doc) throw Error("HTTP 404");
  return doc;
}
const weekly = load("src/lib/weekly-leaderboard.ts", { "./admin-firestore": { firestore }, "./weekly-season": season });
async function main() {
  let calls = [];
  const current = { week: season.weekId(), churches: [
    { key: "one", name: "One", points: 10 }, { key: "two", name: "Two", points: 10 },
    { key: "three", name: "Three", points: 5 },
  ] };
  const route = load("src/app/api/weekly-leaderboard/route.ts", {
    "@/lib/weekly-season": season,
    "@/lib/weekly-leaderboard": { weeklyReport: async week => {
      calls.push(week); return week ? { week, churches: [] } : current;
    } },
  });
  const standing = async key => (await route.GET(new Request("https://example.test/api/weekly-leaderboard?church=" + key))).json();
  assert.deepEqual((await standing("two")).churchStanding, { rank: 1, points: 10, leading: true });
  assert.deepEqual((await standing("three")).churchStanding, { rank: 3, points: 5, leading: false });
  assert.equal((await standing("missing")).churchStanding, null);
  assert.ok(calls.every(week => week === undefined));
  const board = await (await route.GET(new Request("https://example.test/api/weekly-leaderboard"))).json();
  assert.deepEqual(board.previous.leaders, []);
  const live = await weekly.calculateWeek(week);
  assert.equal(live.metrics.games, 301);
  assert.equal(live.metrics.penalizedGames, 1);
  assert.equal(live.metrics.deductions, 2);
  assert.equal(live.churches[0].points, 600);
  assert.equal(live.churches[1].points, 2);
  assert.equal(live.overall.uid, "a");
  assert.equal(live.modes.daily.uid, "daily-player");
  assert.equal(live.modes.solo.uid, "solo-player");
  assert.equal(live.modes.battle.uid, "a");
  assert.equal(live.churches[1].best.uid, "b");
  const final = await weekly.finalizeWeek(week);
  assert.equal(final.finalized, true);
  assert.deepEqual(await weekly.archivedWeek(week), final);
  assert.deepEqual(await weekly.finalizeWeek(week), final);
  await assert.rejects(() => weekly.finalizeWeek(season.weekId()), /completed weeks/);
  console.log("Weekly leaderboard checks passed.");
}
main().catch(e => { console.error(e); process.exitCode = 1; });
