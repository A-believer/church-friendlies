const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const { outputText } = ts.transpileModule(fs.readFileSync("src/lib/firestore-transport.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const exportsObject = {};
new Function("exports", outputText)(exportsObject);
const { createFirestoreTransport } = exportsObject;
const reply = (status, data = {}) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

async function main() {
  let calls = 0, active = 0, peak = 0;
  const transport = createFirestoreTransport(async () => {
    calls++; active++; peak = Math.max(peak, active);
    await new Promise(resolve => setTimeout(resolve, 5));
    active--;
    return reply(200, { calls });
  });
  const url = "https://example.test/documents/items?pageSize=10";
  await Promise.all(Array.from({ length: 12 }, () => transport.request(url)));
  assert.equal(calls, 1, "identical reads coalesce");
  await transport.request(url);
  assert.equal(calls, 1, "reads are briefly cached");
  await Promise.all(Array.from({ length: 9 }, (_, i) => transport.request(`${url}&n=${i}`)));
  assert.ok(peak <= 3, "concurrency is bounded");
  await transport.request("https://example.test/documents/items/1", { method: "PATCH", body: "{}" });
  const before = calls;
  await transport.request(url);
  assert.equal(calls, before + 1, "successful writes invalidate reads");

  let attempts = 0;
  const retry = createFirestoreTransport(async () => ++attempts === 1 ? reply(429, { error: { message: "Rate limit" } }) : reply(200, { ok: true }));
  assert.equal((await retry.request(url)).ok, true);
  assert.equal(attempts, 2);
  let quotaCalls = 0;
  const quota = createFirestoreTransport(async () => { quotaCalls++; return reply(429, { error: { message: "Daily quota exceeded" } }); });
  const failures = await Promise.all([quota.request(url), quota.request(url)]);
  assert.ok(failures.every(r => r.status === 429));
  assert.equal(quotaCalls, 1, "daily quota errors are not retried");
  await quota.request("https://example.test/documents/items/1", { method: "PATCH" });
  assert.equal(quotaCalls, 2, "writes are never retried");
  console.log("Firestore transport validation passed.");
}
main().catch(err => { console.error(err); process.exitCode = 1; });
