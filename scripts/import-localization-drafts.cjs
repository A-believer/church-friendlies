const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const sourceDir = path.join(root, "campaign", "localization", "source");
const draftRoot = path.join(root, "campaign", "localization", "draft");
const outputRoot = path.join(root, "src", "locales");
const reports = {};

for (const locale of ["es", "fr"]) {
  const draftDir = path.join(draftRoot, locale);
  const uiRows = readCsv(path.join(draftDir, `interface.${locale}.csv`));
  const questionRows = readCsv(path.join(draftDir, `questions.${locale}.csv`));
  const storyRows = readCsv(path.join(draftDir, `stories.${locale}.csv`));
  const challengeRows = readCsv(path.join(draftDir, `story-challenges.${locale}.csv`));
  const counts = [
    validateRows("interface", path.join(sourceDir, "interface.en.csv"), uiRows),
    validateRows("questions", path.join(sourceDir, "questions.en.csv"), questionRows),
    validateRows("stories", path.join(sourceDir, "stories.en.csv"), storyRows),
    validateRows("story challenges", path.join(sourceDir, "story-challenges.en.csv"), challengeRows),
  ];
  const ui = Object.fromEntries(uiRows.map(row => [row.source, row.translation]));
  const dictionary = { ...ui };
  for (const row of [...questionRows, ...storyRows, ...challengeRows]) {
    if (row.source && row.translation) dictionary[row.source] = row.translation;
  }
  for (const row of readCsv(path.join(sourceDir, "bible-book-names.csv"))) {
    if (row.en && row[locale]) dictionary[row.en] = row[locale];
  }
  const questionText = Object.fromEntries(questionRows.map(row => [row.id, row.translation]));
  const storyText = Object.fromEntries(storyRows.map(row => [row.id, row.translation]));
  const challengeText = Object.fromEntries(challengeRows.map(row => [row.id, row.translation]));

  const questions = readJson(path.join(sourceDir, "questions.en.json")).map(question => ({
    ...question,
    question: required(questionText, `${question.id}.question`),
    options: question.options.map((option, index) => required(questionText, `${question.id}.option${index + 1}`)),
    reference: required(questionText, `${question.id}.reference`),
  }));
  const stories = readJson(path.join(sourceDir, "stories.en.json")).map(story => ({
    ...story,
    title: required(storyText, `${story.id}.title`),
    region: required(storyText, `${story.id}.region`),
    theme: required(storyText, `${story.id}.theme`),
    chapters: story.chapters.map(chapter => ({
      ...chapter,
      ...(chapter.book ? { book: required(storyText, `${story.id}.${chapter.id}.book`) } : {}),
      title: required(storyText, `${story.id}.${chapter.id}.title`),
      theme: required(storyText, `${story.id}.${chapter.id}.theme`),
      scenes: chapter.scenes.map((scene, index) => ({
        ...scene,
        title: required(storyText, `${story.id}.${chapter.id}.scene${index + 1}.title`),
        passage: required(storyText, `${story.id}.${chapter.id}.scene${index + 1}.passage`),
        insight: required(storyText, `${story.id}.${chapter.id}.scene${index + 1}.insight`),
      })),
    })),
  }));
  const storyChallenges = {};
  for (const [id, prompt] of Object.entries(readJson(path.join(sourceDir, "story-challenges.en.json")))) {
    storyChallenges[id] = {
      prompt: required(challengeText, `${id}.prompt`),
      options: prompt.options.map((option, index) => required(challengeText, `${id}.option${index + 1}`)),
      correct: prompt.correct,
      explanation: required(challengeText, `${id}.explanation`),
    };
  }

  const localeOut = path.join(outputRoot, locale);
  fs.mkdirSync(localeOut, { recursive: true });
  writeJson(path.join(localeOut, "interface.json"), ui);
  writeJson(path.join(localeOut, "dictionary.json"), dictionary);
  writeJson(path.join(localeOut, "reminders.json"), {
    daily: { title: required(ui, "Your daily challenge is ready"), body: required(ui, "Five Bible questions are waiting for you.") },
    weekly: { title: required(ui, "New weekly challenges"), body: required(ui, "Explore this week’s learning goals and start playing.") },
    encouragement: { title: required(ui, "Time for a little Bible trivia?"), body: required(ui, "Take a quick Solo Walk and keep your learning habit going.") },
  });
  writeJson(path.join(localeOut, "questions.json"), questions);
  writeJson(path.join(localeOut, "stories.json"), stories);
  writeJson(path.join(localeOut, "story-challenges.json"), storyChallenges);
  reports[locale] = { rows: counts, questionCount: questions.length, storyCount: stories.length,
    storyChallengeCount: Object.keys(storyChallenges).length,
    unchangedTranslations: [...uiRows, ...questionRows, ...storyRows, ...challengeRows]
      .filter(row => row.source === row.translation).length };
}

writeJson(path.join(root, "campaign", "localization", "import-report.json"), reports);
console.log(JSON.stringify(reports, null, 2));

function readCsv(filename) {
  const source = fs.readFileSync(filename, "utf8").replace(/^\uFEFF/, "").trimEnd();
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < source.length; index++) {
    const char = source[index];
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') { cell += '"'; index++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (char !== "\r") cell += char;
  }
  if (row.length || cell) { row.push(cell); rows.push(row); }
  const [headers, ...body] = rows;
  return body.map(cells => Object.fromEntries(headers.map((header, i) => [header, cells[i] ?? ""])));
}

function validateRows(name, sourceFile, translatedRows) {
  const sourceRows = readCsv(sourceFile);
  const translated = new Map(translatedRows.map(row => [row.id, row]));
  const expected = new Map(sourceRows.map(row => [row.id, row.source]));
  const missing = sourceRows.filter(row => !translated.has(row.id) || !translated.get(row.id).translation.trim());
  const extra = translatedRows.filter(row => !expected.has(row.id));
  const mismatched = translatedRows.filter(row => expected.has(row.id) && expected.get(row.id) !== row.source);
  const badPlaceholders = translatedRows.filter(row => placeholderShape(row.source) !== placeholderShape(row.translation));
  if (missing.length || extra.length || mismatched.length || badPlaceholders.length || translatedRows.length !== sourceRows.length) {
    throw new Error(`${name}: ${missing.length} missing translations, ${extra.length} unexpected rows, ${mismatched.length} source mismatches, ${badPlaceholders.length} placeholder mismatches; expected ${sourceRows.length}, got ${translatedRows.length}.`);
  }
  return { sourceRows: sourceRows.length, translatedRows: translatedRows.length };
}

function placeholderShape(value) {
  return [...String(value).matchAll(/\{\d+\}/g)].map(match => match[0]).sort().join("|");
}

function required(map, key) {
  if (!map[key]) throw new Error(`Missing translation: ${key}`);
  return map[key];
}

function readJson(filename) { return JSON.parse(fs.readFileSync(filename, "utf8")); }
function writeJson(filename, value) { fs.writeFileSync(filename, `${JSON.stringify(value, null, 2)}\n`); }
