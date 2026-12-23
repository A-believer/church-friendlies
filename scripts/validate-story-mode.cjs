const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const output = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  cache.set(file, exports);
  new Function("exports", "require", output)(exports, name => name.startsWith("./")
    ? load(`src/lib/${name.slice(2)}.ts`) : require(name));
  return exports;
}
const { bibleLibrary } = load("src/lib/bible-library.ts");
const { genesisStories, studyConnections, storyScenes } = load("src/lib/genesis-stories.ts");
const { storyQuestions } = load("src/lib/story-mode-questions.ts");
const { readStoryProgress } = load("src/lib/story-progress.ts");
const { stories } = load("src/lib/story-library.ts");
const { lawQuestions } = load("src/lib/law-questions.ts");
const kjv = require("../src/lib/kjv-law.json");
assert.deepEqual(kjv.map(book => book.length), [50, 40, 27, 36, 34]);
for (const book of stories) {
  book.chapters.forEach((chapter, index) => {
    assert(chapter.start >= 1 && chapter.end <= kjv[stories.indexOf(book)].length);
    for (const level of ["easy", "medium", "apologist", "hard", "expert"]) {
      const questions = lawQuestions(book.id, index, level);
      assert.equal(questions.length, 5);
      for (const q of questions) {
        assert.equal(q.options.length, 4);
        assert.equal(new Set(q.options).size, 4);
        assert(q.options[q.correct]);
      }
    }
  });
}
assert.deepEqual(bibleLibrary.map(t => t.sections.flatMap(s => s.books).length), [39, 27]);
assert.equal(studyConnections.length, genesisStories.length);
assert.deepEqual(genesisStories.flatMap(s => Array.from({length: s.end - s.start + 1}, (_, i) => s.start + i)),
  Array.from({length: 50}, (_, i) => i + 1));
genesisStories.forEach((story, i) => {
  assert(storyScenes(story).length);
  for (const level of ["easy", "medium", "apologist", "hard", "expert"]) {
    const questions = storyQuestions(i, level);
    assert.equal(questions.length, 3);
    for (const q of questions) {
      assert.equal(q.options.length, 3);
      assert.equal(new Set(q.options).size, 3);
      assert(q.options[q.correct]);
    }
  }
});
const migrated = readStoryProgress(JSON.stringify({version: 1, active: "genesis", completed: {genesis: [true,true,true]},
  cursor: {genesis: {chapter: 3, beat: 0}}, reviews: {}}));
assert.deepEqual(migrated.completed.genesis, [true]);
assert.equal(migrated.cursor.genesis.chapter, 1);
console.log("Bible library, Genesis coverage, questions and migration passed.");

