const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const Module = require("node:module");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "campaign", "localization", "source");
fs.mkdirSync(output, { recursive: true });

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "server-only") return {};
  return originalLoad.call(this, request, parent, isMain);
};
require.extensions[".ts"] = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      resolveJsonModule: true,
    },
  });
  module._compile(compiled.outputText, filename);
};

const questionData = require(path.join(root, "src", "lib", "question-data.ts"));
const storyData = require(path.join(root, "src", "lib", "story-library.ts"));
const storyQuestionData = require(path.join(root, "src", "lib", "law-questions.ts"));
const levels = require(path.join(root, "src", "lib", "questions.ts")).LEVELS;
writeJson("questions.en.json", questionData.QUESTIONS);
writeJson("stories.en.json", storyData.stories);

const phrases = new Map();
[
  "Church Friendlies — Bible Quiz Games",
  "Know the Word? Put your Bible knowledge to the test with quick quizzes and friendly church vs church challenges. Play, discover, and help your church rise.",
  "Church Friendlies — Play the Word",
  "Five questions. One friendly challenge. Test your Bible knowledge and help your church rise.",
  "Five questions. One friendly challenge.",
  "CHURCH FRIENDLIES",
  "Keep learning with us",
  "Bible learning • Church Friendlies",
  "Card downloaded.",
  "Couldn’t download the card. Please try again.",
  "Challenge link copied.",
  "Copy the challenge link from the invite panel.",
  "Your daily challenge is ready",
  "Five Bible questions are waiting for you.",
  "New weekly challenges",
  "Explore this week’s learning goals and start playing.",
  "Time for a little Bible trivia?",
  "Take a quick Solo Walk and keep your learning habit going.",
].forEach(value => phrases.set(value, true));
const appRoot = path.join(root, "src", "app");
const componentRoot = path.join(root, "src", "components");
for (const filename of [...sourceFiles(appRoot), ...sourceFiles(componentRoot)]) {
  if (filename.split(path.sep).some(part => part === "admin" || part === "api")) continue;
  const source = fs.readFileSync(filename, "utf8");
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true,
    filename.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  visit(file);

  function visit(node) {
    if (ts.isJsxText(node)) add(node.text);
    if (ts.isStringLiteral(node)) add(node.text);
    if (ts.isNoSubstitutionTemplateLiteral(node)) add(node.text);
    if (ts.isTemplateExpression(node)) {
      let value = node.head.text;
      for (const span of node.templateSpans) value += `{${node.templateSpans.indexOf(span) + 1}}${span.literal.text}`;
      add(value);
    }
    if (ts.isJsxAttribute(node) && node.initializer && ts.isStringLiteral(node.initializer)
      && ["title", "placeholder", "aria-label", "aria-description", "aria-roledescription", "aria-valuetext", "alt"].includes(node.name.getText(file))) {
      add(node.initializer.text);
    }
    ts.forEachChild(node, visit);
  }

  function add(value) {
    addPhrase(value);
  }
}
for (const filename of [...sourceFiles(path.join(root, "src", "lib")), ...sourceFiles(path.join(appRoot, "api"))]) {
  if (filename.split(path.sep).some(part => part === "admin")) continue;
  const source = fs.readFileSync(filename, "utf8");
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true,
    filename.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  collectErrors(file);
  function collectErrors(node) {
    if (ts.isCallExpression(node)) {
      const callName = node.expression.getText(file);
      if (/\b(?:GameError|Error)$/.test(callName)) {
        const message = /GameError$/.test(callName) ? node.arguments[1] : node.arguments[0];
        if (message && (ts.isStringLiteral(message) || ts.isNoSubstitutionTemplateLiteral(message))) addPhrase(message.text);
      }
    }
    if (ts.isPropertyAssignment(node) && node.name.getText(file) === "error" && node.initializer
      && (ts.isStringLiteral(node.initializer) || ts.isNoSubstitutionTemplateLiteral(node.initializer))) addPhrase(node.initializer.text);
    ts.forEachChild(node, collectErrors);
  }
}
for (const filename of [
  path.join(root, "src", "lib", "duel-history.ts"),
  path.join(root, "src", "lib", "weekly-quests.ts"),
]) {
  const source = fs.readFileSync(filename, "utf8");
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  collectPlayerData(file);
  function collectPlayerData(node) {
    if (ts.isStringLiteral(node)) addPhrase(node.text);
    if (ts.isTemplateExpression(node)) {
      let value = node.head.text;
      node.templateSpans.forEach((span, index) => { value += `{${index + 1}}${span.literal.text}`; });
      addPhrase(value);
    }
    ts.forEachChild(node, collectPlayerData);
  }
}
for (const message of [
  "Beginner", "Familiar Bible stories and foundations", "Enthusiast", "Recall stories, people and places",
  "Apologist", "Connect passages and explain biblical arguments", "Theologian",
  "Trace complex arguments and scriptural parallels", "Elder",
  "Integrate precise details across biblical passages",
]) addPhrase(message);
const uiRows = [...phrases.keys()].sort((a, b) => a.localeCompare(b)).map((source, index) => ({
  id: `ui-${String(index + 1).padStart(4, "0")}`,
  source,
}));
writeCsv("interface.en.csv", ["id", "source"], uiRows);

const questionRows = [];
for (const question of questionData.QUESTIONS) {
  questionRows.push({ id: `${question.id}.question`, source: question.question });
  question.options.forEach((option, index) => questionRows.push({ id: `${question.id}.option${index + 1}`, source: option }));
  questionRows.push({ id: `${question.id}.reference`, source: question.reference });
}
writeCsv("questions.en.csv", ["id", "source"], questionRows);

const storyRows = [];
for (const story of storyData.stories) {
  for (const field of ["title", "region", "theme"]) storyRows.push({ id: `${story.id}.${field}`, source: story[field] });
  for (const chapter of story.chapters) {
    for (const field of ["book", "title", "theme"]) {
      if (chapter[field]) storyRows.push({ id: `${story.id}.${chapter.id}.${field}`, source: chapter[field] });
    }
    chapter.scenes.forEach((scene, index) => {
      for (const field of ["title", "passage", "insight"]) storyRows.push({ id: `${story.id}.${chapter.id}.scene${index + 1}.${field}`, source: scene[field] });
    });
  }
}
writeCsv("stories.en.csv", ["id", "source"], storyRows);

const storyChallengeRows = [];
const storyChallenges = {};
for (const story of storyData.stories) {
  for (let chapterIndex = 0; chapterIndex < story.chapters.length; chapterIndex++) {
    for (const level of levels) {
      const questions = storyQuestionData.lawQuestions(story.id, chapterIndex, level);
      questions.forEach((question, questionIndex) => {
        const key = `${story.id}.${chapterIndex}.${level}.${questionIndex}`;
        storyChallenges[key] = question;
        storyChallengeRows.push({ id: `${key}.prompt`, source: question.prompt });
        question.options.forEach((option, optionIndex) => storyChallengeRows.push({
          id: `${key}.option${optionIndex + 1}`, source: option,
        }));
        storyChallengeRows.push({ id: `${key}.explanation`, source: question.explanation });
      });
    }
  }
}
writeJson("story-challenges.en.json", storyChallenges);
writeCsv("story-challenges.en.csv", ["id", "source"], storyChallengeRows);

console.log(JSON.stringify({ questions: questionData.QUESTIONS.length, stories: storyData.stories.length,
  chapters: storyData.stories.reduce((sum, story) => sum + story.chapters.length, 0),
  storyFields: storyRows.length, interfacePhrases: uiRows.length, questionFields: questionRows.length,
  storyChallengeQuestions: Object.keys(storyChallenges).length, storyChallengeFields: storyChallengeRows.length,
  output: path.relative(root, output) }, null, 2));

function sourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(full) : /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

function writeJson(filename, value) {
  fs.writeFileSync(path.join(output, filename), `${JSON.stringify(value, null, 2)}\n`);
}

function writeCsv(filename, fields, rows) {
  const cell = value => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const lines = [fields, ...rows.map(row => fields.map(field => row[field]))]
    .map(row => row.map(cell).join(","));
  fs.writeFileSync(path.join(output, filename), `${lines.join("\n")}\n`);
}

function addPhrase(value) {
  const text = String(value).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, " ").trim();
  if (text.length > 1 && /\p{L}/u.test(text)
    && !/^url\(#[^)]+\)$/i.test(text)
    && !/^\{\d+\}-(?:cover|paper|glow|sky|ground)$/i.test(text)
    && !/^(?:https?:\/\/|\/|@\/|#[0-9a-f]{3,8}\b)/i.test(text)
    && !/^_[a-z]+$/i.test(text)
    && !/^\.env\.[\w.-]+$/i.test(text)
    && !/^[\w-]+\.(?:local|tsx?|json|svg|png|jpg|ico)$/i.test(text)) phrases.set(text, true);
}
