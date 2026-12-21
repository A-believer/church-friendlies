const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const source = ts.transpileModule(fs.readFileSync("src/lib/player-auth.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const exportsObject = {};
new Function("exports", "require", source)(exportsObject, require);
const { verifiedPlayer } = exportsObject;
const originalFetch = global.fetch;
const originalNow = Date.now;
let now = 1_800_000_000_000;
Date.now = () => now;
process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "test-key";
const token = exp => `header.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.signature`;
const request = value => new Request("https://example.test", { headers: { authorization: `Bearer ${value}` } });
let calls = 0, status = 200, user = { localId: "player" };
global.fetch = async () => {
  calls++;
  await Promise.resolve();
  return Response.json({ users: [user] }, { status });
};
async function main() {
  const valid = request(token(now / 1000 + 60));
  assert.deepEqual(await Promise.all(Array.from({ length: 10 }, () => verifiedPlayer(valid))), Array(10).fill("player"));
  assert.equal(calls, 1, "concurrent verification coalesces");
  assert.equal(await verifiedPlayer(valid), "player");
  assert.equal(calls, 1, "successful verification is reused");
  now += 20_001;
  user = { localId: "player", disabled: true };
  assert.equal(await verifiedPlayer(valid), null);
  assert.equal(calls, 2, "disabled accounts are rejected after cache expiry");
  user = { localId: "player" };
  status = 503;
  await assert.rejects(() => verifiedPlayer(valid), /unavailable/);
  status = 200;
  const soon = request(token(now / 1000 + 1));
  await verifiedPlayer(soon);
  now += 1001;
  await verifiedPlayer(soon);
  assert.equal(calls, 5, "cache never outlives the token");
  assert.equal(await verifiedPlayer(request("bad token")), null);
  console.log("Player authentication cache validation passed.");
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  global.fetch = originalFetch; Date.now = originalNow;
});
