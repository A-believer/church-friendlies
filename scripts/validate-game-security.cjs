const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const crypto = require("node:crypto");
function load(path, deps = {}) {
  const js = ts.transpile(fs.readFileSync(path, "utf8"), { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 });
  const exports = {};
  new Function("exports", "require", js)(exports, name => {
    if (name in deps) return deps[name];
    if (name === "node:crypto") return crypto;
    throw Error("Unexpected import " + name);
  });
  return exports;
}
process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "test-project";
const docs = new Map();
let version = 0, now = 1800000000000;
const realNow = Date.now;
Date.now = () => now;
const pathOf = name => name.split("/documents/")[1];
async function firestore(path, init = {}) {
  if (path !== ":commit") {
    const doc = docs.get(path.slice(1));
    if (!doc) throw Error("Firestore returned HTTP 404.");
    return structuredClone(doc);
  }
  const { writes } = JSON.parse(init.body);
  for (const w of writes) {
    const p = pathOf(w.update.name), old = docs.get(p), pre = w.currentDocument;
    if ((pre?.exists === false && old) || (pre?.updateTime && old?.updateTime !== pre.updateTime)) throw Error("Conflict");
  }
  for (const w of writes) {
    const p = pathOf(w.update.name), old = docs.get(p);
    const fields = w.updateMask ? { ...old.fields, ...w.update.fields } : { ...w.update.fields };
    for (const t of w.updateTransforms ?? []) {
      if (t.setToServerValue) fields[t.fieldPath] = { timestampValue: new Date(now).toISOString() };
      if (t.increment) fields[t.fieldPath] = { integerValue: String(Number(fields[t.fieldPath]?.integerValue ?? 0) + Number(t.increment.integerValue)) };
    }
    docs.set(p, { name: w.update.name, fields, updateTime: String(++version) });
  }
  return {};
}
const shared = load("src/lib/questions.ts");
const bank = Array.from({ length: 8 }, (_, i) => ({
  id: "q" + i, difficulty: "easy", question: "Question " + i, options: ["right", "a", "b", "c"], reference: "Ref " + i,
}));
const selector = load("src/lib/question-bank.ts", { "./questions": shared });
const game = load("src/lib/game-security.ts", { "./admin-firestore": { firestore }, "./question-store": { managedQuestions: async () => bank },
  "./question-bank": selector, "./questions": shared, "./battle-timing": load("src/lib/battle-timing.ts") });
async function main() {
  const profile = { denomKey: "church", denomName: "Church", denomAbbr: "CH", country: "Ghana" };
  const first = await game.startRound("alice", "easy", undefined, profile);
  assert.equal(first.question.reference, undefined);
  assert.equal(first.answers.length, 0);
  await assert.rejects(() => game.startRound("alice", "easy", undefined, profile), /wait/);
  await assert.rejects(() => game.answerRound("mallory", first.roundId, 0, "right"), /unavailable/);
  await assert.rejects(() => game.answerRound("alice", first.roundId, 0, "invalid"), /Invalid choice/);
  let view = await game.answerRound("alice", first.roundId, 0, "right");
  assert.equal(view.score, 1);
  assert.equal(view.question, null);
  const retry = await game.answerRound("alice", first.roundId, 0, "a");
  assert.equal(retry.score, 1);
  assert.equal(retry.result.chosen, "right");
  await assert.rejects(() => game.answerRound("alice", first.roundId, 1, "right"), /not started/);
  for (let i = 1; i < 5; i++) {
    now = view.starts + 1;
    view = await game.answerRound("alice", first.roundId, i, i === 4 ? "right" : "a");
  }
  assert.equal(view.score, 2);
  assert.equal(view.finished, true);
  const saved = await game.finishRound("alice", first.roundId);
  assert.deepEqual(await game.finishRound("alice", first.roundId), saved);
  assert.equal(docs.get("denominations/church").fields.rankingPoints.integerValue, "2");
  await assert.rejects(() => game.finishRound("mallory", first.roundId), /unavailable/);
  now += 4000;
  const matchId = "abcdefghijklmnopqrst";
  docs.set("matches/" + matchId, { fields: { info: { mapValue: { fields: Object.fromEntries(["bob", "carol"].map(uid =>
    [uid, { mapValue: { fields: { denomKey: { stringValue: profile.denomKey } } } }])) } },
    players: { arrayValue: { values: ["bob", "carol"].map(stringValue => ({ stringValue })) } },
    level: { stringValue: "easy" }, createdAt: { timestampValue: new Date(now).toISOString() } }, updateTime: "match" });
  const bob = await game.startRound("bob", "easy", matchId, profile);
  const carol = await game.startRound("carol", "easy", matchId, profile);
  assert.equal(bob.question, null);
  await assert.rejects(() => game.startRound("mallory", "easy", matchId, profile), /unavailable/);
  await assert.rejects(() => game.answerRound("bob", bob.roundId, 0, "right"), /not started/);
  now = bob.starts + 1;
  assert.equal((await game.resumeRound("bob", bob.roundId)).question.id, (await game.resumeRound("carol", carol.roundId)).question.id);
  let bv, cv;
  for (let i = 0; i < 5; i++) {
    bv = await game.answerRound("bob", bob.roundId, i, "right");
    if (i === 0) await assert.rejects(() => game.finishRound("bob", bob.roundId), /incomplete/);
    cv = await game.answerRound("carol", carol.roundId, i, "a");
    now = bv.starts + 1;
  }
  assert.equal(bv.score, 5);
  assert.equal(cv.score, 0);
  await game.finishRound("bob", bob.roundId);
  assert.equal(docs.get("activities/" + bob.roundId).fields.won.booleanValue, true);
  console.log("Game security checks passed.");
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => { Date.now = realNow; });
