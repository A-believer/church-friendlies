const fs = require("node:fs");

const locales = ["es", "fr"];
const dictionaries = Object.fromEntries(locales.map(locale => [locale,
  JSON.parse(fs.readFileSync(`src/locales/${locale}/dictionary.json`, "utf8"))]));
const keys = [...new Set(locales.flatMap(locale => Object.keys(dictionaries[locale])))];
const report = Object.fromEntries(locales.map(locale => {
  const dictionary = dictionaries[locale];
  const missing = keys.filter(key => !Object.hasOwn(dictionary, key));
  const unchanged = keys.filter(key => Object.hasOwn(dictionary, key) && dictionary[key] === key
    && /[A-Za-zÀ-ÿ]/.test(key) && !key.startsWith("./"));
  return [locale, {
    sourceKeys: keys.length,
    translatedKeys: keys.length - missing.length,
    missingCount: missing.length,
    unchangedValueCount: unchanged.length,
    missing,
    unchanged,
  }];
}));

console.log(JSON.stringify({
  note: "Coverage checks compare Spanish and French key parity. They do not assess fluency, Scripture accuracy, theology, or whether an unchanged phrase is intentional. Review candidates with a fluent speaker.",
  locales: report,
}, null, 2));
