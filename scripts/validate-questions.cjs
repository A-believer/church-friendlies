const assert = require("node:assert/strict");
const { loadProjectModule } = require("./load-project-module.cjs");
const { QUESTIONS } = loadProjectModule("src/lib/question-data.ts");
const { LEVELS, scoreAnswer, LEVEL_INFO } = loadProjectModule("src/lib/questions.ts");
const { validQuestion, selectQuestions } = loadProjectModule("src/lib/question-bank.ts");

assert.equal(QUESTIONS.length, 1000);
assert.equal(new Set(QUESTIONS.map(q => q.id)).size, QUESTIONS.length, "unique IDs");
assert.equal(new Set(QUESTIONS.map(q => q.question.trim().toLowerCase())).size, QUESTIONS.length, "unique prompts");
for (const q of QUESTIONS) assert.ok(validQuestion(q), q.id);
for (const level of LEVELS) {
  const count = QUESTIONS.filter(q => q.difficulty === level).length;
  assert.equal(count, 200, level);
  assert.equal(selectQuestions(QUESTIONS, level).length, 5);
  assert.equal(scoreAnswer(true, level), LEVEL_INFO[level].weight);
}
console.log("Validated 1,000 playable questions, 200 per difficulty.");
