export type BibleSection = { title: string; books: string[] };
export type Testament = { title: string; sections: BibleSection[] };
const books = (list: string) => list.split("|");

// Protestant 66-book ordering, grouped by literary section.
export const bibleLibrary: Testament[] = [
  { title: "Old Testament", sections: [
    { title: "Law (Pentateuch / Torah)", books: books("Genesis|Exodus|Leviticus|Numbers|Deuteronomy") },
    { title: "History", books: books("Joshua|Judges|Ruth|1 Samuel|2 Samuel|1 Kings|2 Kings|1 Chronicles|2 Chronicles|Ezra|Nehemiah|Esther") },
    { title: "Poetry & Wisdom", books: books("Job|Psalms|Proverbs|Ecclesiastes|Song of Solomon") },
    { title: "Major Prophets", books: books("Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel") },
    { title: "Minor Prophets", books: books("Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi") },
  ] },
  { title: "New Testament", sections: [
    { title: "Gospels", books: books("Matthew|Mark|Luke|John") },
    { title: "History", books: books("Acts") },
    { title: "Letters (Epistles)", books: books("Romans|1 Corinthians|2 Corinthians|Galatians|Ephesians|Philippians|Colossians|1 Thessalonians|2 Thessalonians|1 Timothy|2 Timothy|Titus|Philemon|Hebrews|James|1 Peter|2 Peter|1 John|2 John|3 John|Jude") },
    { title: "Apocalyptic / Prophecy", books: books("Revelation") },
  ] },
];
