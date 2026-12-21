import { EXTRA_QUESTIONS } from "./additional-questions";
import { LEVEL_QUESTIONS } from "./level-questions";
import { ADVANCED_QUESTIONS } from "./advanced-questions";
import { STORY_QUESTIONS } from "./story-questions";
import { FAITH_QUESTIONS } from "./faith-questions";

export type Difficulty = "easy" | "medium" | "hard" | "expert";

export interface Question {
  id: string;
  difficulty: Difficulty;
  question: string;
  /** options[0] is ALWAYS the correct answer. Options are shuffled at runtime. */
  options: [string, string, string, string];
  reference: string;
}

const BASE_QUESTIONS: Question[] = [
  // ───────────── EASY (novice) ─────────────
  { id: "e1", difficulty: "easy", question: "Who built the ark?", options: ["Noah", "Moses", "Abraham", "Elijah"], reference: "Genesis 6:13-14" },
  { id: "e2", difficulty: "easy", question: "What is the first book of the Bible?", options: ["Genesis", "Exodus", "Matthew", "Psalms"], reference: "Genesis 1:1" },
  { id: "e3", difficulty: "easy", question: "In which town was Jesus born?", options: ["Bethlehem", "Nazareth", "Jerusalem", "Capernaum"], reference: "Matthew 2:1" },
  { id: "e4", difficulty: "easy", question: "Who killed the giant Goliath?", options: ["David", "Saul", "Samson", "Jonathan"], reference: "1 Samuel 17:50" },
  { id: "e5", difficulty: "easy", question: "How many apostles did Jesus appoint in Mark's account?", options: ["12", "7", "10", "70"], reference: "Mark 3:14" },
  { id: "e6", difficulty: "easy", question: "Who was swallowed by a great fish?", options: ["Jonah", "Peter", "Jeremiah", "Paul"], reference: "Jonah 1:17" },
  { id: "e7", difficulty: "easy", question: "What was the name of the mother of Jesus?", options: ["Mary", "Martha", "Elizabeth", "Sarah"], reference: "Matthew 1:18" },
  { id: "e8", difficulty: "easy", question: "Who led the Israelites out of Egypt?", options: ["Moses", "Joshua", "Aaron", "Joseph"], reference: "Exodus 3:10" },
  { id: "e9", difficulty: "easy", question: "Who was the first man God created?", options: ["Adam", "Noah", "Abel", "Seth"], reference: "Genesis 2:7" },
  { id: "e10", difficulty: "easy", question: "On which day did God rest from His work of creation?", options: ["The seventh day", "The first day", "The sixth day", "The third day"], reference: "Genesis 2:2" },
  { id: "e11", difficulty: "easy", question: "Which disciple betrayed Jesus?", options: ["Judas Iscariot", "Peter", "Thomas", "John"], reference: "Matthew 26:14-16" },
  { id: "e12", difficulty: "easy", question: "Which disciple denied Jesus three times?", options: ["Peter", "Judas Iscariot", "Andrew", "James"], reference: "Luke 22:61" },
  { id: "e13", difficulty: "easy", question: "What is the last book of the Bible?", options: ["Revelation", "Jude", "Malachi", "Acts"], reference: "Revelation 1:1" },
  { id: "e14", difficulty: "easy", question: "At which town did Jesus turn water into wine?", options: ["Cana", "Bethany", "Jericho", "Nain"], reference: "John 2:1-11" },
  { id: "e15", difficulty: "easy", question: "What did God give Moses on Mount Sinai?", options: ["The Ten Commandments", "A golden calf", "A staff", "Manna"], reference: "Exodus 20; 31:18" },
  { id: "e16", difficulty: "easy", question: "Who was thrown into the lions' den?", options: ["Daniel", "Joseph", "Jeremiah", "Shadrach"], reference: "Daniel 6:16" },
  { id: "e17", difficulty: "easy", question: "Complete John 3:16: \"For God so loved the ___...\"", options: ["world", "church", "prophets", "righteous"], reference: "John 3:16" },
  { id: "e18", difficulty: "easy", question: "Whose great strength was connected to his uncut hair?", options: ["Samson", "Gideon", "David", "Absalom"], reference: "Judges 16:17" },
  { id: "e19", difficulty: "easy", question: "In which garden did God place Adam and Eve?", options: ["Eden", "Gethsemane", "Goshen", "Canaan"], reference: "Genesis 2:8" },
  { id: "e20", difficulty: "easy", question: "Who baptized Jesus?", options: ["John the Baptist", "Peter", "Andrew", "Philip"], reference: "Matthew 3:13" },
  { id: "e21", difficulty: "easy", question: "How many books are in the Protestant Bible?", options: ["66", "73", "39", "27"], reference: "Old Testament (39) + New Testament (27)" },
  { id: "e22", difficulty: "easy", question: "Jesus fed 5,000 men with how many loaves and fish?", options: ["5 loaves and 2 fish", "7 loaves and 3 fish", "2 loaves and 5 fish", "12 loaves and 2 fish"], reference: "Matthew 14:17-21" },
  { id: "e23", difficulty: "easy", question: "Who was Abraham's wife?", options: ["Sarah", "Rebekah", "Rachel", "Leah"], reference: "Genesis 17:15" },
  { id: "e24", difficulty: "easy", question: "Complete Psalm 23:1: \"The LORD is my ___\"", options: ["shepherd", "rock", "light", "fortress"], reference: "Psalm 23:1" },
  { id: "e25", difficulty: "easy", question: "What did Jesus die on?", options: ["A cross", "A tree in Eden", "An altar", "A mountain"], reference: "John 19:17-18" },

  // ───────────── MEDIUM (growing) ─────────────
  { id: "m1", difficulty: "medium", question: "Who was the first king of Israel?", options: ["Saul", "David", "Solomon", "Samuel"], reference: "1 Samuel 10:1" },
  { id: "m2", difficulty: "medium", question: "Who wrote most of the letters (epistles) in the New Testament?", options: ["Paul", "Peter", "John", "James"], reference: "Romans – Philemon" },
  { id: "m3", difficulty: "medium", question: "What other name does Acts give for Saul?", options: ["Paul", "Simon", "Silas", "Stephen"], reference: "Acts 13:9" },
  { id: "m4", difficulty: "medium", question: "Which book first records the Ten Commandments?", options: ["Exodus", "Deuteronomy", "Leviticus", "Genesis"], reference: "Exodus 20" },
  { id: "m5", difficulty: "medium", question: "Who was sold into slavery by his brothers?", options: ["Joseph", "Benjamin", "Jacob", "Reuben"], reference: "Genesis 37:28" },
  { id: "m6", difficulty: "medium", question: "How many plagues did God send on Egypt?", options: ["10", "7", "12", "40"], reference: "Exodus 7–12" },
  { id: "m7", difficulty: "medium", question: "Which king asked God for wisdom?", options: ["Solomon", "David", "Hezekiah", "Josiah"], reference: "1 Kings 3:9" },
  { id: "m8", difficulty: "medium", question: "Who was Moses' brother?", options: ["Aaron", "Joshua", "Caleb", "Levi"], reference: "Exodus 4:14" },
  { id: "m9", difficulty: "medium", question: "Which brief statement in John 11:35 describes Jesus?", options: ["Jesus wept.", "Pray without ceasing.", "Rejoice evermore.", "God is love."], reference: "John 11:35" },
  { id: "m10", difficulty: "medium", question: "On which mountain did Elijah confront the prophets of Baal?", options: ["Mount Carmel", "Mount Sinai", "Mount Zion", "Mount of Olives"], reference: "1 Kings 18:19-20" },
  { id: "m11", difficulty: "medium", question: "Who was chosen to replace Judas Iscariot as an apostle?", options: ["Matthias", "Barnabas", "Silas", "Timothy"], reference: "Acts 1:26" },
  { id: "m12", difficulty: "medium", question: "Which book lists the \"fruit of the Spirit\"?", options: ["Galatians", "Romans", "Ephesians", "Philippians"], reference: "Galatians 5:22-23" },
  { id: "m13", difficulty: "medium", question: "Which disciple doubted Jesus' resurrection until he saw Him?", options: ["Thomas", "Peter", "Philip", "Bartholomew"], reference: "John 20:24-29" },
  { id: "m14", difficulty: "medium", question: "Which tax collector climbed a sycamore tree to see Jesus?", options: ["Zacchaeus", "Matthew", "Nicodemus", "Bartimaeus"], reference: "Luke 19:1-4" },
  { id: "m15", difficulty: "medium", question: "What was the name of Ruth's mother-in-law?", options: ["Naomi", "Orpah", "Hannah", "Leah"], reference: "Ruth 1:3-4" },
  { id: "m16", difficulty: "medium", question: "Who was the first Christian martyr?", options: ["Stephen", "James", "Peter", "Paul"], reference: "Acts 7:59-60" },
  { id: "m17", difficulty: "medium", question: "For how many days and nights did it rain during the flood?", options: ["40", "7", "150", "30"], reference: "Genesis 7:12" },
  { id: "m18", difficulty: "medium", question: "Which prophet was taken up to heaven in a whirlwind?", options: ["Elijah", "Elisha", "Enoch", "Isaiah"], reference: "2 Kings 2:11" },
  { id: "m19", difficulty: "medium", question: "Which Gospel writer was a physician?", options: ["Luke", "Mark", "Matthew", "John"], reference: "Colossians 4:14" },
  { id: "m20", difficulty: "medium", question: "Who led Israel into the Promised Land after Moses died?", options: ["Joshua", "Caleb", "Gideon", "Aaron"], reference: "Joshua 1:1-2" },
  { id: "m21", difficulty: "medium", question: "To whom did Esau sell his birthright?", options: ["Jacob", "Isaac", "Laban", "Ishmael"], reference: "Genesis 25:33" },
  { id: "m22", difficulty: "medium", question: "What new name did God give Jacob?", options: ["Israel", "Judah", "Abraham", "Peniel"], reference: "Genesis 32:28" },
  { id: "m23", difficulty: "medium", question: "Saul (Paul) met Jesus in a bright light on the road to which city?", options: ["Damascus", "Jerusalem", "Antioch", "Tarsus"], reference: "Acts 9:3" },
  { id: "m24", difficulty: "medium", question: "Which chapter is known as the \"love chapter\"?", options: ["1 Corinthians 13", "John 3", "Romans 8", "Psalm 91"], reference: "1 Corinthians 13" },
  { id: "m25", difficulty: "medium", question: "Which queen risked her life to save the Jews in Persia?", options: ["Esther", "Vashti", "Jezebel", "Queen of Sheba"], reference: "Esther 4:16" },
  { id: "m26", difficulty: "medium", question: "Who interpreted Pharaoh's dreams about cows and grain?", options: ["Joseph", "Daniel", "Moses", "Nehemiah"], reference: "Genesis 41:25" },

  // ───────────── HARD (expert) ─────────────
  { id: "h1", difficulty: "hard", question: "Who was the father of John the Baptist?", options: ["Zechariah", "Joseph", "Simeon", "Eli"], reference: "Luke 1:13" },
  { id: "h2", difficulty: "hard", question: "Who is the oldest man recorded in the Bible?", options: ["Methuselah", "Noah", "Adam", "Enoch"], reference: "Genesis 5:27" },
  { id: "h3", difficulty: "hard", question: "Which prophet was told to marry Gomer?", options: ["Hosea", "Amos", "Joel", "Micah"], reference: "Hosea 1:2-3" },
  { id: "h4", difficulty: "hard", question: "Which left-handed judge killed King Eglon of Moab?", options: ["Ehud", "Othniel", "Shamgar", "Jephthah"], reference: "Judges 3:15-21" },
  { id: "h5", difficulty: "hard", question: "Which king of Salem and priest of God Most High blessed Abram?", options: ["Melchizedek", "Abimelech", "Jethro", "Lot"], reference: "Genesis 14:18-19" },
  { id: "h6", difficulty: "hard", question: "How many books are in the Protestant Old Testament?", options: ["39", "27", "46", "40"], reference: "Genesis – Malachi" },
  { id: "h7", difficulty: "hard", question: "In Joppa, Peter stayed for many days with whom?", options: ["Simon the tanner", "Cornelius", "Simon the sorcerer", "Aeneas"], reference: "Acts 9:43" },
  { id: "h8", difficulty: "hard", question: "Who was the high priest that year when Jesus was tried?", options: ["Caiaphas", "Annas", "Eli", "Zadok"], reference: "John 18:13" },
  { id: "h9", difficulty: "hard", question: "Who explained Scripture to the Ethiopian eunuch and baptized him?", options: ["Philip", "Peter", "Paul", "Barnabas"], reference: "Acts 8:35-38" },
  { id: "h10", difficulty: "hard", question: "What is the shortest book in the Old Testament?", options: ["Obadiah", "Jonah", "Haggai", "Ruth"], reference: "Obadiah (21 verses)" },
  { id: "h11", difficulty: "hard", question: "Which young man fell from a window while Paul was preaching?", options: ["Eutychus", "Onesimus", "Tychicus", "Trophimus"], reference: "Acts 20:9" },
  { id: "h12", difficulty: "hard", question: "Which book's Hebrew text does not explicitly mention God?", options: ["Esther", "Ruth", "Jonah", "Lamentations"], reference: "Hebrew text of Esther" },
  { id: "h13", difficulty: "hard", question: "Which woman was a prophetess and judge of Israel?", options: ["Deborah", "Jael", "Miriam", "Huldah"], reference: "Judges 4:4" },
  { id: "h14", difficulty: "hard", question: "Which Babylonian king saw a hand writing on the wall?", options: ["Belshazzar", "Nebuchadnezzar", "Darius", "Cyrus"], reference: "Daniel 5:1-5" },
  { id: "h15", difficulty: "hard", question: "What Babylonian name was given to Hananiah?", options: ["Shadrach", "Meshach", "Abednego", "Belteshazzar"], reference: "Daniel 1:7" },
  { id: "h16", difficulty: "hard", question: "Who was King David's great-grandmother?", options: ["Ruth", "Naomi", "Rahab", "Tamar"], reference: "Ruth 4:17" },
  { id: "h17", difficulty: "hard", question: "Who became the first king of the northern kingdom of Israel after the split?", options: ["Jeroboam", "Rehoboam", "Ahab", "Omri"], reference: "1 Kings 12:20" },
  { id: "h18", difficulty: "hard", question: "On which island did John receive the Revelation?", options: ["Patmos", "Crete", "Cyprus", "Malta"], reference: "Revelation 1:9" },
  { id: "h19", difficulty: "hard", question: "What was the name of Timothy's grandmother?", options: ["Lois", "Eunice", "Lydia", "Priscilla"], reference: "2 Timothy 1:5" },
  { id: "h20", difficulty: "hard", question: "How many churches are addressed in Revelation chapters 2 and 3?", options: ["7", "12", "5", "10"], reference: "Revelation 1:11" },
  { id: "h21", difficulty: "hard", question: "Who was Abraham's father?", options: ["Terah", "Nahor", "Haran", "Shem"], reference: "Genesis 11:26" },
  { id: "h22", difficulty: "hard", question: "Which prophet saw a vision of a valley of dry bones?", options: ["Ezekiel", "Jeremiah", "Daniel", "Zechariah"], reference: "Ezekiel 37:1" },
  { id: "h23", difficulty: "hard", question: "What does the name \"Immanuel\" mean?", options: ["God with us", "God saves", "Prince of Peace", "God is gracious"], reference: "Matthew 1:23" },
  { id: "h24", difficulty: "hard", question: "Who hid the two Israelite spies in Jericho?", options: ["Rahab", "Deborah", "Jael", "Abigail"], reference: "Joshua 2:1-4" },
  { id: "h25", difficulty: "hard", question: "Who was the mother of the prophet Samuel?", options: ["Hannah", "Peninnah", "Elizabeth", "Rachel"], reference: "1 Samuel 1:20" },
];

// Older matches may still reference these IDs. Keep them available for
// resolving saved matches, while excluding them from new rounds.
const retiredIds = new Set(["e17", "e21", "e24", "e34", "e66", "m9", "m19", "m24", "m49", "m73", "h10", "h12", "h52"]);
const previousQuestions = [...BASE_QUESTIONS, ...EXTRA_QUESTIONS, ...ADVANCED_QUESTIONS];
export const QUESTIONS: Question[] = [
  ...previousQuestions.filter(q => !retiredIds.has(q.id) &&
    !/\b(?:complete|which (?:bible )?(?:book|chapter|verse|letter|gospel|psalm))\b/i.test(q.question)),
  ...STORY_QUESTIONS.filter(q => {
    const index = Number(q.id.split("-").at(-1));
    return index > 6;
  }),
  ...FAITH_QUESTIONS,
];

export const QUESTIONS_BY_ID: Record<string, Question> = Object.fromEntries(
  [...previousQuestions, ...LEVEL_QUESTIONS, ...STORY_QUESTIONS, ...FAITH_QUESTIONS].map((q) => [q.id, q])
);

/** Seconds allowed per question. */
export const TIME_LIMIT: Record<Difficulty, number> = {
  easy: 15,
  medium: 12,
  hard: 10,
  expert: 8,
};

export const QUESTIONS_PER_GAME = 5;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const LEVELS: Difficulty[] = ["easy", "medium", "hard", "expert"];
export const LEVEL_INFO: Record<Difficulty, { name: string; description: string; weight: number }> = {
  easy: { name: "Beginner", description: "Familiar Bible stories and foundations", weight: 1 },
  medium: { name: "Enthusiast", description: "Recall stories, people and places", weight: 2 },
  hard: { name: "Theologian", description: "Story details and connections with less time", weight: 3 },
  expert: { name: "Elder", description: "Faster rounds on people, events and teachings", weight: 4 },
};

export function pickQuestionIds(level: Difficulty = "medium"): string[] {
  return shuffle(QUESTIONS.filter(q => q.difficulty === level)).slice(0, QUESTIONS_PER_GAME).map(q => q.id);
}

/** Returns shuffled options for display. Uses a seed so both battle players see the same order. */
export function shuffledOptions(q: Question, seed: string): string[] {
  let h = 0;
  for (const c of seed + q.id) h = (Math.imul(31, h) + c.charCodeAt(0)) | 0;
  const rand = () => {
    h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) | 0;
    return ((h >>> 0) % 10000) / 10000;
  };
  const a = [...q.options];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function scoreAnswer(correct: boolean, level: Difficulty = "easy"): number {
  return correct ? LEVEL_INFO[level].weight : 0;
}
