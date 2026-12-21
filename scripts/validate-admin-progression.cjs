const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
function load(file, deps = {}) {
  const js = ts.transpile(fs.readFileSync(file, "utf8"), { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 });
  const exports = {};
  new Function("exports", "require", js)(exports, name => {
    if (name in deps) return deps[name];
    throw Error("Unexpected import " + name);
  });
  return exports;
}
const players = [{ xp: 0 }, { xp: 100 }, { xp: 210, referrals: 1 }, { xp: 460 }, { xp: 58410, referrals: 2 }];
const xp = load("src/lib/player-xp.ts");
async function firestore(path, init) {
  if (path.startsWith("/referralRewards")) return { documents: [{ name: "referralRewards/new", fields: {
    referrerUid: { stringValue: "inviter" }, referredUid: { stringValue: "new" }, xp: { integerValue: "100" },
  } }] };
  assert.equal(path, ":runAggregationQuery");
  const query = JSON.parse(init.body).structuredAggregationQuery;
  const matches = (p, f) => {
    if (f.compositeFilter) return f.compositeFilter.filters.every(x => matches(p, x));
    const { op, value } = f.fieldFilter;
    return op === "LESS_THAN" ? p.xp < Number(value.integerValue) : p.xp >= Number(value.integerValue);
  };
  const rows = players.filter(p => !query.structuredQuery.where || matches(p, query.structuredQuery.where));
  const fields = {};
  for (const a of query.aggregations) {
    const value = a.count ? rows.length : rows.reduce((s, p) => s + (p[a.sum.field.fieldPath] ?? 0), 0);
    fields[a.alias] = { integerValue: String(value) };
  }
  return [{ result: { aggregateFields: fields } }];
}
const report = load("src/lib/admin-progression.ts", { "./admin-firestore": { firestore },
  "./firestore-transport": { firestoreTransport: { memoize: (_key, _ttl, fn) => fn() } }, "./player-xp": xp });
async function main() {
  const r = await report.adminProgression();
  assert.equal(r.players, 5); assert.equal(r.referrals, 3);
  assert.equal(r.hardUnlocked, 3); assert.equal(r.expertUnlocked, 2);
  assert.equal(r.bands.reduce((n, b) => n + b.players, 0), 5);
  assert.equal(r.recent[0].xp, 100);
  let allowed = false;
  const route = load("src/app/api/admin/progression/route.ts", {
    "@/lib/admin-auth": { isAdmin: async () => allowed }, "@/lib/admin-progression": { adminProgression: async () => r },
  });
  assert.equal((await route.GET()).status, 401);
  allowed = true;
  assert.equal((await route.GET()).status, 200);
  console.log("Admin progression checks passed.");
}
main().catch(e => { console.error(e); process.exitCode = 1; });
