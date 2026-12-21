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
    if (name === "server-only") return {};
    throw new Error(`Unexpected import: ${name}`);
  });
  return exports;
}

const extra = load("src/lib/additional-questions.ts");
const advanced = load("src/lib/advanced-questions.ts");
const stories = load("src/lib/story-questions.ts");
const faith = load("src/lib/faith-questions.ts");
const { QUESTIONS } = load("src/lib/question-data.ts", {
  "./level-questions": load("src/lib/level-questions.ts"), "./additional-questions": extra, "./advanced-questions": advanced,
  "./story-questions": stories,
  "./faith-questions": faith,
});
const shared = load("src/lib/questions.ts");
const bank = load("src/lib/question-bank.ts", { "./questions": shared, "node:crypto": require("node:crypto") });
const { scoreAnswer } = shared;
assert.equal(scoreAnswer(true), 1);
assert.equal(scoreAnswer(false), 0);
assert.equal(advanced.ADVANCED_QUESTIONS.length, 100);
assert.equal(stories.STORY_QUESTIONS.length, 100);
assert.equal(faith.FAITH_QUESTIONS.length, 26);
assert.equal(QUESTIONS.length, 385);
assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length);
assert.equal(new Set(QUESTIONS.map((q) => q.question.toLowerCase())).size, QUESTIONS.length);
for (const q of QUESTIONS) {
  assert.ok(!q.id.startsWith("level-"), q.id);
  assert.doesNotMatch(q.question, /which bible book contains chapter|complete .*(?:\d+:\d+|___)/i, q.id);
  assert.ok(["easy", "medium", "hard", "expert"].includes(q.difficulty), q.id);
  assert.ok(q.reference && q.question, q.id);
  assert.equal(q.options.length, 4, q.id);
  assert.equal(new Set(q.options).size, 4, q.id);
}
for (const level of ["easy", "medium", "hard", "expert"]) {
  assert.ok(QUESTIONS.filter(q => q.difficulty === level).length >= 25);
  const picked = bank.selectQuestions(QUESTIONS, level);
  assert.equal(picked.length, 5);
  assert.ok(picked.every(q => q.difficulty === level));
}
console.log(`Validated ${QUESTIONS.length} playable questions and level selection.`);

