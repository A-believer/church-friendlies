const fs = require("node:fs");
const path = require("node:path");

const books = [
  ["GEN", "Genesis"], ["EXO", "Exodus"], ["LEV", "Leviticus"], ["NUM", "Numbers"], ["DEU", "Deuteronomy"],
  ["JOS", "Joshua"], ["JDG", "Judges"], ["RUT", "Ruth"], ["1SA", "1 Samuel"], ["2SA", "2 Samuel"],
  ["1KI", "1 Kings"], ["2KI", "2 Kings"], ["1CH", "1 Chronicles"], ["2CH", "2 Chronicles"], ["EZR", "Ezra"],
  ["NEH", "Nehemiah"], ["EST", "Esther"], ["JOB", "Job"], ["PSA", "Psalms"], ["PRO", "Proverbs"],
  ["ECC", "Ecclesiastes"], ["SNG", "Song of Solomon"], ["ISA", "Isaiah"], ["JER", "Jeremiah"], ["LAM", "Lamentations"],
  ["EZK", "Ezekiel"], ["DAN", "Daniel"], ["HOS", "Hosea"], ["JOL", "Joel"], ["AMO", "Amos"], ["OBA", "Obadiah"],
  ["JON", "Jonah"], ["MIC", "Micah"], ["NAM", "Nahum"], ["HAB", "Habakkuk"], ["ZEP", "Zephaniah"],
  ["HAG", "Haggai"], ["ZEC", "Zechariah"], ["MAL", "Malachi"], ["MAT", "Matthew"], ["MRK", "Mark"],
  ["LUK", "Luke"], ["JHN", "John"], ["ACT", "Acts"], ["ROM", "Romans"], ["1CO", "1 Corinthians"],
  ["2CO", "2 Corinthians"], ["GAL", "Galatians"], ["EPH", "Ephesians"], ["PHP", "Philippians"], ["COL", "Colossians"],
  ["1TH", "1 Thessalonians"], ["2TH", "2 Thessalonians"], ["1TI", "1 Timothy"], ["2TI", "2 Timothy"], ["TIT", "Titus"],
  ["PHM", "Philemon"], ["HEB", "Hebrews"], ["JAS", "James"], ["1PE", "1 Peter"], ["2PE", "2 Peter"],
  ["1JN", "1 John"], ["2JN", "2 John"], ["3JN", "3 John"], ["JUD", "Jude"], ["REV", "Revelation"],
];

function cleanVerse(raw) {
  return raw
    .replace(/\\f\b[\s\S]*?\\f\*/g, " ")
    .replace(/\\x\b[\s\S]*?\\x\*/g, " ")
    .replace(/\\w\s+([^|\\]*?)\|[^\\]*?\\w\*/g, "$1")
    .replace(/\\\+?[a-z][a-z0-9-]*\*?/gi, " ")
    .replace(/\|[^\\\s]+/g, " ")
    .replace(/[¶§]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseBook(source) {
  const id = source.match(/^\\id\s+([A-Z0-9]{3})/m)?.[1];
  if (!id) throw new Error("USFM book is missing an id marker");
  const chapters = [];
  let currentChapter = 0;
  const markers = [...source.matchAll(/\\c\s+(\d+)\b|\\v\s+([0-9]+[a-z]?(?:-[0-9]+[a-z]?)?)\s*/gi)];
  for (let index = 0; index < markers.length; index++) {
    const marker = markers[index];
    const bodyStart = marker.index + marker[0].length;
    const bodyEnd = markers[index + 1]?.index ?? source.length;
    if (marker[1]) {
      currentChapter = Number(marker[1]);
      chapters[currentChapter - 1] = [];
      continue;
    }
    if (!currentChapter) throw new Error(`${id}: verse before first chapter`);
    const text = cleanVerse(source.slice(bodyStart, bodyEnd));
    if (!text) continue;
    chapters[currentChapter - 1].push({ number: marker[2], text });
  }
  return { id, chapters };
}

function main() {
  const [, , sourceRoot, outputRoot] = process.argv;
  if (!sourceRoot || !outputRoot) throw new Error("Usage: node scripts/import-bible-usfm.cjs <source-root> <output-root>");
  const byCode = new Map(books);
  const allFiles = fs.readdirSync(sourceRoot, { recursive: true }).filter(file => String(file).toLowerCase().endsWith(".usfm"));
  const corpus = {};
  for (const file of allFiles) {
    const parsed = parseBook(fs.readFileSync(path.join(sourceRoot, file), "utf8"));
    const title = byCode.get(parsed.id);
    if (!title) continue;
    if (corpus[title]) throw new Error(`Duplicate book in source: ${title}`);
    corpus[title] = parsed.chapters;
  }
  const missing = books.map(([, title]) => title).filter(title => !corpus[title]);
  if (missing.length) throw new Error(`Missing canonical books: ${missing.join(", ")}`);
  fs.mkdirSync(outputRoot, { recursive: true });
  const oldBooks = new Set(books.slice(0, 39).map(([, title]) => title));
  for (const [name, titles] of [["old-testament", [...oldBooks]], ["new-testament", books.slice(39).map(([, title]) => title)]]) {
    const testament = Object.fromEntries(titles.map(title => [title, corpus[title]]));
    const output = path.join(outputRoot, `${name}.json`);
    fs.writeFileSync(output, `${JSON.stringify(testament)}\n`);
    console.log(`Wrote ${titles.length} books to ${output}`);
  }
}

main();
