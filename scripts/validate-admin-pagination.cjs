const assert = require("node:assert/strict");
const fs = require("node:fs");
const crypto = require("node:crypto");
const ts = require("typescript");

function load(file, deps = {}) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  new Function("exports", "require", outputText)(exports, name => {
    if (name in deps) return deps[name];
    if (name === "node:crypto") return crypto;
    throw new Error(`Unexpected import: ${name}`);
  });
  return exports;
}
const key = crypto.generateKeyPairSync("rsa", { modulusLength: 1024 }).privateKey.export({ type: "pkcs8", format: "pem" });
process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({ project_id: "test", client_email: "test@example.test", private_key: key });
process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "test";
const str = stringValue => ({ stringValue });
const activities = Array.from({ length: 137 }, (_, i) => ({
  name: `activities/a${i}`, fields: { uid: str(`u${i}`), denomName: str(i % 2 ? "North" : "South"),
    country: str("Unknown"), mode: str(i % 2 ? "solo" : "battle"), level: str("easy"),
    voided: { booleanValue: i % 3 === 0 }, points: { integerValue: String(i) } },
}));
const players = activities.map((a, i) => ({ name: `players/u${i}`, fields: {
  displayName: str(`Player ${i}`), denomName: a.fields.denomName, country: str("Unknown"),
} }));
global.fetch = async input => {
  const url = new URL(input);
  if (url.hostname === "oauth2.googleapis.com") return { ok: true, json: async () => ({ access_token: "test", expires_in: 3600 }) };
  if (url.pathname.includes("/playerXp/")) return { ok: false, status: 404, json: async () => ({}) };
  const docs = url.pathname.endsWith("/activities") ? activities : players;
  const start = Number(url.searchParams.get("pageToken") || 0);
  const end = start + Number(url.searchParams.get("pageSize"));
  return { ok: true, json: async () => ({ documents: docs.slice(start, end), nextPageToken: end < docs.length ? String(end) : "" }) };
};
const admin = load("src/lib/admin-firestore.ts", {
  "./questions": load("src/lib/questions.ts"),
  "./game-stats": {}, "./admin-pagination": load("src/lib/admin-pagination.ts"),
  "./firestore-transport": load("src/lib/firestore-transport.ts"),
  "./player-xp": load("src/lib/player-xp.ts"),
});
async function collect(fetchPage, field) {
  const rows = [];
  let token = "";
  do {
    const page = await fetchPage(token);
    assert.ok(page[field].length <= 10);
    if (page.nextPageToken) assert.equal(page[field].length, 10);
    rows.push(...page[field]);
    token = page.nextPageToken;
  } while (token);
  return rows;
}
async function main() {
  const all = await collect(token => admin.listActivities(token), "activities");
  assert.equal(all.length, 137);
  assert.equal(new Set(all.map(a => a.id)).size, 137);
  const filtered = await collect(token => admin.listActivities(token, "createdAt", "desc", "solo", "", "active", "easy", "north"), "activities");
  assert.equal(filtered.length, activities.filter((_, i) => i % 2 && i % 3).length);
  assert.ok(filtered.every(a => a.mode === "solo" && !a.voided && a.denomName === "North"));
  const found = await collect(token => admin.listPlayers(token, "North", "Unknown"), "players");
  assert.equal(found.length, 68);
  await assert.rejects(() => admin.listPlayers("invalid-token"), /Invalid page token/);
  console.log("Admin pagination validation passed.");
}
main().catch(err => { console.error(err); process.exitCode = 1; });
