const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const docs = new Map();
let version = 0;
process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "test-project";
async function firestore(route, init) {
  if (route !== ":commit") {
    const doc = docs.get(route.slice(1));
    if (!doc) throw Error("HTTP 404");
    return structuredClone(doc);
  }
  const writes = JSON.parse(init.body).writes;
  for (const w of writes) {
    const key = w.update.name.split("/documents/")[1];
    const old = docs.get(key);
    if ((w.currentDocument?.exists === false && old) ||
        (w.currentDocument?.updateTime && old?.updateTime !== w.currentDocument.updateTime)) throw Error("Activity changed");
  }
  for (const w of writes) {
    const key = w.update.name.split("/documents/")[1];
    const fields = { ...(docs.get(key)?.fields ?? {}), ...w.update.fields };
    for (const t of w.updateTransforms ?? []) {
      if (t.increment) fields[t.fieldPath] = { integerValue: String(Number(fields[t.fieldPath]?.integerValue ?? 0) + Number(t.increment.integerValue)) };
    }
    docs.set(key, { fields, updateTime: String(++version) });
  }
}
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  const js = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("exports", "require", js)(exports, name => {
    if (name === "./admin-firestore") return { firestore };
    return name.startsWith("./") ? load(path.join("src/lib", name.slice(2) + ".ts")) : require(name);
  });
  return exports;
}
async function main() {
  const api = load("src/lib/story-challenge-server.ts");
  const { LEVELS, LEVEL_INFO } = load("src/lib/questions.ts");
  const { roundXp } = load("src/lib/player-xp.ts");
  let total = 0;
  for (const level of LEVELS) {
    const start = await api.startStoryRound("player", "genesis", 0, level);
    assert.deepEqual(Object.keys(start.question).sort(), ["options", "prompt"]);
    await assert.rejects(() => api.updateStoryRound("other", start.id, 0, 0, false), /unavailable/);
    await assert.rejects(() => api.updateStoryRound("player", start.id, 0, null, false), /Time remains/);
    for (let i = 0; i < 5; i++) {
      const saved = JSON.parse(docs.get("storyRounds/" + start.id).fields.state.stringValue);
      const correct = saved.questions[i].correct;
      const answer = await api.updateStoryRound("player", start.id, i, correct, false);
      assert.equal(answer.score, i + 1);
      if (i < 4) {
        const next = await api.updateStoryRound("player", start.id, i, null, true);
        assert.equal(next.step, i + 1);
        assert.equal((await api.updateStoryRound("player", start.id, i, null, true)).step, i + 1);
      } else {
        const xp = roundXp(LEVEL_INFO[level].weight, 5);
        total += xp;
        assert.equal(answer.xp, xp);
        assert.equal(answer.awarded, true);
        const repeat = await api.updateStoryRound("player", start.id, i, correct, false);
        assert.equal(repeat.awarded, false);
        assert.equal(Number(docs.get("playerXp/player").fields.xp.integerValue), total);
      }
    }
  }
  console.log("Story challenge ownership, difficulty XP, timing and duplicate awards passed.");
}
main().catch(e => { console.error(e); process.exitCode = 1; });
