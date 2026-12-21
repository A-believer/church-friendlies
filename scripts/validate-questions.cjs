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
const advanced = load("src/lib/advanced-questions.ts");
const { QUESTIONS, pickQuestionIds, QUESTIONS_BY_ID, scoreAnswer, TIME_LIMIT } = load("src/lib/questions.ts", {
  "./level-questions": load("src/lib/level-questions.ts"), "./additional-questions": extra, "./advanced-questions": advanced,
});
assert.equal(scoreAnswer(true), 1);
assert.equal(scoreAnswer(false), 0);
assert.equal(QUESTIONS.length, 800);
assert.equal(advanced.ADVANCED_QUESTIONS.length, 100);
assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, 800);
assert.equal(new Set(QUESTIONS.map((q) => q.question.toLowerCase())).size, 800);
for (const q of QUESTIONS) {
  assert.ok(["easy", "medium", "hard", "expert"].includes(q.difficulty), q.id);
  assert.ok(q.reference && q.question, q.id);
  assert.equal(q.options.length, 4, q.id);
  assert.equal(new Set(q.options).size, 4, q.id);
}
for (const level of ["easy", "medium", "hard", "expert"]) {
  assert.equal(QUESTIONS.filter(q => q.difficulty === level).length, 200);
  const picked = pickQuestionIds(level).map(id => QUESTIONS_BY_ID[id]);
  assert.equal(picked.length, 5);
  assert.ok(picked.every(q => q.difficulty === level));
}
console.log("Validated 800 questions and level selection.");

