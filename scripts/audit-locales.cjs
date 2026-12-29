const fs = require("node:fs");

const sourceRows = readCsv("campaign/localization/source/interface.en.csv");
const source = new Map(sourceRows.map(row => [row.id, row.source]));
const locales = ["es", "fr"];
const report = Object.fromEntries(locales.map(locale => {
  const interfaceMap = JSON.parse(fs.readFileSync(`src/locales/${locale}/interface.json`, "utf8"));
  const dictionary = JSON.parse(fs.readFileSync(`src/locales/${locale}/dictionary.json`, "utf8"));
  const missingInterface = [...source].filter(([, phrase]) => !interfaceMap[phrase]).map(([id, phrase]) => ({ id, phrase }));
  const missingDictionary = [...source].filter(([, phrase]) => !dictionary[phrase]).map(([id, phrase]) => ({ id, phrase }));
  const badPlaceholders = [...source].filter(([, phrase]) => interfaceMap[phrase] && dictionary[phrase]
    && (placeholderShape(phrase) !== placeholderShape(interfaceMap[phrase])
      || placeholderShape(phrase) !== placeholderShape(dictionary[phrase])))
    .map(([id, phrase]) => ({ id, phrase, interface: interfaceMap[phrase], dictionary: dictionary[phrase] }));
  const unchanged = [...source].filter(([, phrase]) => dictionary[phrase] === phrase && /[A-Za-zÀ-ÿ]/.test(phrase))
    .map(([id, phrase]) => ({ id, phrase }));
  return [locale, {
    sourcePhrases: source.size,
    missingFromInterface: missingInterface,
    missingFromDictionary: missingDictionary,
    placeholderMismatches: badPlaceholders,
    unchangedSourceStrings: unchanged,
  }];
}));

const summary = Object.fromEntries(Object.entries(report).map(([locale, item]) => [locale, {
  sourcePhrases: item.sourcePhrases,
  missingFromInterface: item.missingFromInterface.length,
  missingFromDictionary: item.missingFromDictionary.length,
  placeholderMismatches: item.placeholderMismatches.length,
  unchangedSourceStrings: item.unchangedSourceStrings.length,
}]));
const fullReport = {
  note: "This audit checks source phrase coverage only. Unchanged strings may be proper nouns, names, references, or intentional English. It does not assess translation quality.",
  locales: report,
};
const outputPath = process.argv[2];
if (outputPath) fs.writeFileSync(outputPath, `${JSON.stringify(fullReport, null, 2)}\n`);
console.log(JSON.stringify({ summary, ...(outputPath ? { outputPath } : {}) }, null, 2));

function readCsv(filename) {
  const text = fs.readFileSync(filename, "utf8").replace(/^\uFEFF/, "").trimEnd();
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (char !== "\r") cell += char;
  }
  if (row.length || cell) { row.push(cell); rows.push(row); }
  const [headers, ...body] = rows;
  return body.map(cells => Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ""])));
}

function placeholderShape(value) {
  return [...String(value).matchAll(/\{\d+\}/g)].map(match => match[0]).sort().join("|");
}
