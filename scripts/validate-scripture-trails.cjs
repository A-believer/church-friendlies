const fs = require("node:fs");
const path = require("node:path");

const books = [
  "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi", "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation",
];
const chapterCounts = [
  50, 40, 27, 36, 34, 24, 21, 4, 31, 24, 22, 25, 29, 36, 10, 13, 10, 42, 150, 31, 12, 8,
  66, 52, 5, 48, 12, 14, 3, 9, 1, 4, 7, 3, 3, 3, 2, 14, 4, 28, 16, 24, 21, 28, 16, 16,
  13, 6, 6, 4, 4, 5, 3, 6, 4, 3, 1, 13, 5, 5, 3, 5, 1, 1, 1, 22,
];
const root = path.join(__dirname, "..", "src", "lib", "bible");
const languages = ["en", "es", "fr"];

for (const language of languages) {
  let verseCount = 0;
  for (const [testament, expectedBooks] of [["old", books.slice(0, 39)], ["new", books.slice(39)]]) {
    const filename = path.join(root, language, `${testament}-testament.json`);
    const data = JSON.parse(fs.readFileSync(filename, "utf8"));
    const actualBooks = Object.keys(data);
    if (actualBooks.length !== expectedBooks.length || expectedBooks.some(book => !data[book])) {
      throw new Error(`${language}/${testament}: expected ${expectedBooks.length} canonical books, found ${actualBooks.length}`);
    }
    for (const book of expectedBooks) {
      const chapters = data[book];
      const expectedCount = chapterCounts[books.indexOf(book)];
      if (chapters.length !== expectedCount) throw new Error(`${language}/${book}: expected ${expectedCount} chapters, found ${chapters.length}`);
      for (let chapter = 0; chapter < chapters.length; chapter++) {
        const verses = chapters[chapter];
        if (!verses.length) throw new Error(`${language}/${book} ${chapter + 1}: no verses`);
        for (const verse of verses) {
          if (!verse.number || !verse.text?.trim()) throw new Error(`${language}/${book} ${chapter + 1}: malformed verse`);
          if (/\\[a-z][a-z0-9-]*\*?/i.test(verse.text)) throw new Error(`${language}/${book} ${chapter + 1}:${verse.number}: unstripped USFM marker`);
          verseCount++;
        }
      }
    }
  }
  console.log(`${language}: all 66 books and ${verseCount.toLocaleString("en-US")} non-empty verses validated`);
}

const contentFiles = [
  "story-library.ts", "law-content.ts", "history-content.ts", "gospel-content.ts", "poetry-prophets-content.ts", "letter-content.ts", "revelation-content.ts",
].map(file => fs.readFileSync(path.join(root, "..", file), "utf8"));
const escaped = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
for (const book of books) {
  const declaration = book === "Genesis"
    ? /title:\s*["']Genesis["']/
    : new RegExp(`(?:^|\\n)\\s*(?:"${escaped(book)}"|'${escaped(book)}'|${escaped(book)}):\\s*\\{`);
  if (!contentFiles.some(source => declaration.test(source))) throw new Error(`Missing Scripture Trails stories for ${book}`);
}

const sources = fs.readFileSync(path.join(root, "SOURCES.md"), "utf8");
for (const required of ["King James Version", "Reina-Valera 1909", "Louis Segond 1910", "public-domain"]) {
  if (!sources.includes(required)) throw new Error(`Missing source note: ${required}`);
}
const localizedNames = fs.readFileSync(path.join(root, "book-names.ts"), "utf8");
for (const language of languages) {
  const names = localizedNames.match(new RegExp(`${language}: (\\[[^\\n]+\\])`))?.[1];
  if (!names || JSON.parse(names).length !== books.length) throw new Error(`${language}: expected ${books.length} localized Bible book names`);
}
console.log("Story coverage, source notes and localized book names validated.");
