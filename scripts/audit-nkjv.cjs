const fs = require("node:fs");
const ts = require("typescript");
require.extensions[".ts"] = (m, f) => m._compile(ts.transpile(fs.readFileSync(f, "utf8"), { module: 1 }), f);
const Module = require("node:module");
const originalLoad = Module._load;
Module._load = function (name, ...args) {
  return name === "server-only" ? {} : originalLoad.call(this, name, ...args);
};
const { QUESTIONS } = require("../src/lib/question-data.ts");
const path = process.argv[2];
if (!path) {
  console.error("Usage: node scripts/audit-nkjv.cjs <authorized-nkjv-json>");
  process.exit(1);
}
const bible = JSON.parse(fs.readFileSync(path, "utf8"));
const normalize = s => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const books = new Map(bible.books.map(b => [normalize(b.englishName), b]));
const rows = QUESTIONS.map(q => {
  const match = q.reference.match(/^(.+?) (\d+):(\d+)/);
  const book = match && books.get(normalize(match[1]));
  const verse = book?.chapters.find(c => c.chapter === Number(match[2]))?.verses.find(v => v.number === Number(match[3]));
  const quote = q.question.match(/"([^"]*___[^"]*)"/);
  const filled = quote ? normalize(quote[1].replace("___", q.options[0])) : "";
  const status = !verse ? "reference-needs-review" : quote
    ? (normalize(verse.text).includes(filled) ? "quotation-matches" : "quotation-needs-review")
    : "reference-found-semantic-review-needed";
  return { id: q.id, reference: q.reference, question: q.question, answer: q.options[0], status };
});
console.log(JSON.stringify(rows, null, 2));
