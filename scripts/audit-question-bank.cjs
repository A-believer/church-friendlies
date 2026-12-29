const fs = require("node:fs");
const { loadProjectModule } = require("./load-project-module.cjs");

const { QUESTIONS } = loadProjectModule("src/lib/question-data.ts");
const { LEVELS, LEVEL_INFO } = loadProjectModule("src/lib/questions.ts");
const bible = {
  ...JSON.parse(fs.readFileSync("src/lib/bible/en/old-testament.json", "utf8")),
  ...JSON.parse(fs.readFileSync("src/lib/bible/en/new-testament.json", "utf8")),
};
const bibleBooks = new Map(Object.entries(bible).map(([book, chapters]) => [book.toLocaleLowerCase(), chapters]));
const normalize = value => value.toLocaleLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9]+/g, " ").trim();
const words = value => normalize(value).split(" ").filter(Boolean);
const flags = [];
const questionSeen = new Map();
const promptPairs = [];
const unparsedReferences = [];
const normalized = QUESTIONS.map(q => ({ q, text: normalize(q.question) }));
const missingExplanations = QUESTIONS.filter(q => !q.explanation?.trim()).map(q => ({
  id: q.id, difficulty: q.difficulty, question: q.question, reference: q.reference,
}));

for (const { q, text } of normalized) {
  if (/which bible book contains chapter .* verse .* with these themes or words:/i.test(q.question)) {
    flags.push({ id: q.id, difficulty: q.difficulty, question: q.question, reference: q.reference,
      kind: "templated-book-identification", detail: "Review for clue quality, duplicated structure, and whether this tests recall or only book lookup." });
  }
  const prior = questionSeen.get(text);
  if (prior) flags.push({ id: q.id, difficulty: q.difficulty, question: q.question, reference: q.reference,
    kind: "duplicate-prompt", relatedId: prior, detail: "Exact normalized prompt duplicate." });
  else questionSeen.set(text, q.id);
  for (const part of q.reference.split(";").map(value => value.trim()).filter(Boolean)) {
    const crossChapter = /^(.+?)\s+(\d+):(\d+)-(\d+):(\d+)$/.exec(part);
    const verseRange = /^(.+?)\s+(\d+):(\d+)(?:-(\d+))?$/.exec(part);
    const chapterRange = /^(.+?)\s+(\d+)-(\d+)$/.exec(part);
    const citation = crossChapter ?? verseRange ?? chapterRange;
    if (!citation) {
      if (/\d/.test(part)) unparsedReferences.push({ id: q.id, difficulty: q.difficulty, question: q.question, reference: part });
      continue;
    }
    const bookName = citation[1].toLocaleLowerCase() === "psalm" ? "psalms" : citation[1].toLocaleLowerCase();
    const chapters = bibleBooks.get(bookName);
    if (!chapters) {
      unparsedReferences.push({ id: q.id, difficulty: q.difficulty, question: q.question, reference: part });
      continue;
    }
    let valid = false;
    if (crossChapter && chapters) {
      const start = chapters[Number(crossChapter[2]) - 1];
      const end = chapters[Number(crossChapter[4]) - 1];
      valid = Boolean(start?.some(verse => Number(verse.number) === Number(crossChapter[3]))
        && end?.some(verse => Number(verse.number) === Number(crossChapter[5])));
    } else if (verseRange && chapters) {
      const chapter = chapters[Number(verseRange[2]) - 1];
      const lastVerse = Number(verseRange[4] ?? verseRange[3]);
      valid = Boolean(chapter?.some(verse => Number(verse.number) === Number(verseRange[3]))
        && chapter.some(verse => Number(verse.number) === lastVerse));
    } else if (chapterRange) {
      if (chapters.length === 1) {
        valid = chapters[0].some(verse => Number(verse.number) === Number(chapterRange[2]))
          && chapters[0].some(verse => Number(verse.number) === Number(chapterRange[3]));
      } else {
        valid = Number(chapterRange[2]) >= 1 && Number(chapterRange[3]) <= chapters.length;
      }
    }
    if (!valid) flags.push({ id: q.id, difficulty: q.difficulty, question: q.question, reference: part,
      kind: "reference-not-found-in-kjv", detail: "Citation could not be matched to local public-domain KJV chapter and verse data." });
  }
}

// High overlap is a review hint, not proof that two prompts are duplicates.
for (let i = 0; i < normalized.length; i++) {
  const a = new Set(words(normalized[i].q.question));
  for (let j = i + 1; j < normalized.length; j++) {
    if (normalized[i].q.difficulty !== normalized[j].q.difficulty) continue;
    const b = new Set(words(normalized[j].q.question));
    const overlap = [...a].filter(word => b.has(word)).length;
    const similarity = overlap / (a.size + b.size - overlap);
    if (similarity >= 0.82 && normalized[i].text !== normalized[j].text) {
      promptPairs.push({ id: normalized[i].q.id, relatedId: normalized[j].q.id, difficulty: normalized[i].q.difficulty,
        question: normalized[i].q.question, relatedQuestion: normalized[j].q.question,
        similarity: Number(similarity.toFixed(2)), kind: "similar-prompt" });
    }
  }
}

const byDifficulty = Object.fromEntries(LEVELS.map(level => [level, {
  name: LEVEL_INFO[level].name,
  activeQuestions: QUESTIONS.filter(q => q.difficulty === level).length,
  findings: flags.filter(flag => flag.difficulty === level).length,
  similarPromptPairs: promptPairs.filter(pair => pair.difficulty === level).length,
}]));
const report = {
  generatedAt: new Date().toISOString(),
  note: "Automated findings are review hints. They do not validate biblical meaning or the correctness of an answer.",
  totalQuestions: QUESTIONS.length,
  explanationCoverage: { authored: QUESTIONS.length - missingExplanations.length, missing: missingExplanations.length, needsEditorialReview: missingExplanations },
  byDifficulty, unparsedReferences,
  findings: [...flags, ...promptPairs].sort((a, b) => a.difficulty.localeCompare(b.difficulty) || a.id.localeCompare(b.id)),
};
const outputPath = process.argv[2];
if (outputPath) fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ totalQuestions: report.totalQuestions, byDifficulty, findingCount: report.findings.length,
  unparsedReferenceCount: unparsedReferences.length,
  explanationCoverage: { authored: report.explanationCoverage.authored, missing: report.explanationCoverage.missing },
  ...(outputPath ? { outputPath } : {}), findings: report.findings, unparsedReferences }, null, 2));
