const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

function load(file, dependencies = {}) {
  const source = fs.readFileSync(file, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  new Function("exports", "require", outputText)(exports, (name) => {
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected import: ${name}`);
  });
  return exports;
}

const extra = load("src/lib/additional-questions.ts");
const { QUESTIONS, pickQuestionIds, QUESTIONS_BY_ID, scoreAnswer } = load("src/lib/questions.ts", { "./additional-questions": extra });
assert.equal(scoreAnswer(true), 1);
assert.equal(scoreAnswer(false), 0);
assert.equal(QUESTIONS.length, 200);
assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, 200);
assert.equal(new Set(QUESTIONS.map((q) => q.question.toLowerCase())).size, 200);
for (const q of QUESTIONS) {
  assert.ok(["easy", "medium", "hard"].includes(q.difficulty), q.id);
  assert.ok(q.reference && q.question, q.id);
  assert.equal(q.options.length, 4, q.id);
  assert.equal(new Set(q.options).size, 4, q.id);
}
for (let i = 0; i < 100; i++) {
  const picked = pickQuestionIds().map((id) => QUESTIONS_BY_ID[id]);
  assert.equal(picked.filter((q) => q.difficulty === "easy").length, 2);
  assert.equal(picked.filter((q) => q.difficulty === "medium").length, 2);
  assert.equal(picked.filter((q) => q.difficulty === "hard").length, 1);
  assert.equal(new Set(picked.map((q) => q.id)).size, 5);
}
console.log("Validated 200 questions and game selection.");
