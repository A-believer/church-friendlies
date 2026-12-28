const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

function load(file, dependencies = {}) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  new Function("exports", "require", outputText)(exports, name => {
    if (name in dependencies) return dependencies[name];
    if (name === "node:crypto") return require(name);
    if (name === "server-only") return {};
    throw new Error(`Unexpected import: ${name}`);
  });
  return exports;
}
const questions = load("src/lib/question-data.ts", {
  "./question-revisions": require("./load-project-module.cjs").loadProjectModule("src/lib/question-revisions.ts"),
  "./complex-questions": require("./load-project-module.cjs").loadProjectModule("src/lib/complex-questions.ts"),
  "./question-expansion": require("./load-project-module.cjs").loadProjectModule("src/lib/question-expansion.ts"),
  "./additional-questions": load("src/lib/additional-questions.ts"),
  "./advanced-questions": load("src/lib/advanced-questions.ts"),
  "./level-questions": load("src/lib/level-questions.ts"),
  "./story-questions": load("src/lib/story-questions.ts"),
  "./faith-questions": load("src/lib/faith-questions.ts"),
  "./learning-questions": load("src/lib/learning-questions.ts"),
});
const shared = load("src/lib/questions.ts");
const bank = load("src/lib/question-bank.ts", { "./questions": shared, "node:crypto": require("node:crypto") });
const docs = new Map();
let revision = 0, bankReads = 0;
async function firestore(path, init = {}) {
  const url = new URL(path, "https://example.test");
  if (url.pathname === "/questionOverrides") { bankReads++; return { documents: [...docs.values()] }; }
  const id = url.pathname.split("/").at(-1);
  const old = docs.get(id);
  if (url.searchParams.get("currentDocument.exists") === "false" && old) throw new Error("Activity changed.");
  if (url.searchParams.has("currentDocument.updateTime") && url.searchParams.get("currentDocument.updateTime") !== old?.updateTime) throw new Error("Activity changed.");
  const doc = { name: `questionOverrides/${id}`, fields: JSON.parse(init.body).fields, updateTime: String(++revision) };
  docs.set(id, doc);
  return doc;
}
const store = load("src/lib/question-store.ts", {
  "./questions": shared, "./question-data": questions, "./question-bank": bank, "./admin-firestore": { firestore },
});

async function main() {
  assert.equal((await store.managedQuestions()).filter(q => !q.deleted).length, questions.QUESTIONS.length);
  const before = bankReads;
  await Promise.all(Array.from({ length: 10 }, () => store.gameQuestions()));
  await store.gameQuestions();
  assert.equal(bankReads, before + 1, "game bank loads coalesce and are reused");
  assert.ok(questions.QUESTIONS.every(bank.validQuestion));
  const q = { id: "ignored", difficulty: "easy", question: "Who built the ark?", options: ["Noah", "Moses", "David", "Paul"], reference: "Genesis 6:14" };
  assert.equal(bank.validQuestion({ ...q, options: ["Noah", "noah", "David", "Paul"] }), false);
  const { id } = await store.saveManagedQuestion({ action: "create", question: q });
  assert.ok((await store.gameQuestions()).some(item => item.id === id), "edits invalidate the game bank");
  let item = (await store.managedQuestions()).find(x => x.id === id);
  assert.equal(item.source, "custom");
  await store.saveManagedQuestion({ action: "edit", id, revision: item.revision, question: { ...q, question: "Who made the ark?" } });
  await assert.rejects(() => store.saveManagedQuestion({ action: "delete", id, revision: item.revision }), /changed/);
  item = (await store.managedQuestions()).find(x => x.id === id);
  await store.saveManagedQuestion({ action: "delete", id, revision: item.revision });
  item = (await store.managedQuestions()).find(x => x.id === id);
  assert.equal(item.deleted, true);
  await store.saveManagedQuestion({ action: "restore", id, revision: item.revision });
  assert.equal((await store.managedQuestions()).find(x => x.id === id).deleted, false);
  const builtin = (await store.managedQuestions()).find(x => x.source === "built-in");
  await store.saveManagedQuestion({ action: "delete", id: builtin.id, revision: builtin.revision });
  assert.equal((await store.managedQuestions()).find(x => x.id === builtin.id).deleted, true);
  for (const level of shared.LEVELS) {
    const selected = bank.selectQuestions((await store.managedQuestions()).filter(x => !x.deleted), level);
    assert.equal(selected.length, 5);
    assert.equal(new Set(selected.map(x => x.id)).size, 5);
  }
  assert.throws(() => bank.selectQuestions([], "easy"), /five/);
  console.log("Question bank validation passed.");
}
main().catch(err => { console.error(err); process.exitCode = 1; });
