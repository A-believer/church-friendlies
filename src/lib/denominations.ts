export interface Denomination {
  key: string;
  name: string;
  abbr: string;
  aliases: string[];
}

/** Nigerian churches & denominations are listed first (prioritised), then global ones. */
export const DENOMINATIONS: Denomination[] = [
  { key: "rccg", name: "Redeemed Christian Church of God", abbr: "RCCG", aliases: ["redeemed"] },
  { key: "lfcww", name: "Living Faith Church Worldwide", abbr: "Winners", aliases: ["winners chapel", "lfc", "lfcww", "living faith"] },
  { key: "dclm", name: "Deeper Christian Life Ministry", abbr: "Deeper Life", aliases: ["dclm", "deeper life bible church", "dlbc"] },
  { key: "mfm", name: "Mountain of Fire and Miracles Ministries", abbr: "MFM", aliases: ["mountain of fire"] },
  { key: "christembassy", name: "Christ Embassy (Believers' LoveWorld)", abbr: "Christ Embassy", aliases: ["blw", "believers loveworld", "loveworld"] },
  { key: "catholic", name: "Catholic Church", abbr: "Catholic", aliases: ["roman catholic", "rcc"] },
  { key: "anglican", name: "Church of Nigeria (Anglican Communion)", abbr: "Anglican", aliases: ["con", "church of nigeria"] },
  { key: "methodist", name: "Methodist Church Nigeria", abbr: "Methodist", aliases: ["mcn"] },
  { key: "baptist", name: "Nigerian Baptist Convention", abbr: "Baptist", aliases: ["nbc", "baptist church"] },
  { key: "ecwa", name: "Evangelical Church Winning All", abbr: "ECWA", aliases: ["evangelical church of west africa"] },
  { key: "cac", name: "Christ Apostolic Church", abbr: "CAC", aliases: [] },
  { key: "tac", name: "The Apostolic Church Nigeria", abbr: "TAC", aliases: ["apostolic church"] },
  { key: "ccc", name: "Celestial Church of Christ", abbr: "CCC", aliases: ["celestial"] },
  { key: "cs", name: "Cherubim and Seraphim Church", abbr: "C&S", aliases: ["c and s", "cherubim", "seraphim"] },
  { key: "aog", name: "Assemblies of God Nigeria", abbr: "AG", aliases: ["aog", "assemblies of god"] },
  { key: "foursquare", name: "Foursquare Gospel Church", abbr: "Foursquare", aliases: ["fgc", "four square"] },
  { key: "dunamis", name: "Dunamis International Gospel Centre", abbr: "Dunamis", aliases: ["digc"] },
  { key: "coza", name: "Commonwealth of Zion Assembly", abbr: "COZA", aliases: [] },
  { key: "daystar", name: "Daystar Christian Centre", abbr: "Daystar", aliases: ["dcc"] },
  { key: "hotr", name: "The House on the Rock", abbr: "HOTR", aliases: ["house on the rock"] },
  { key: "salvation", name: "Salvation Ministries", abbr: "Salvation Ministries", aliases: ["home of success"] },
  { key: "gofamint", name: "Gospel Faith Mission International", abbr: "GOFAMINT", aliases: [] },
  { key: "cocin", name: "Church of Christ in Nations", abbr: "COCIN", aliases: [] },
  { key: "presbyterian", name: "Presbyterian Church of Nigeria", abbr: "Presbyterian", aliases: ["pcn"] },
  { key: "sda", name: "Seventh-day Adventist Church", abbr: "SDA", aliases: ["adventist", "seventh day adventist"] },
  { key: "lccn", name: "Lutheran Church of Christ in Nigeria", abbr: "LCCN", aliases: ["lutheran"] },
  { key: "elevation", name: "The Elevation Church", abbr: "Elevation", aliases: ["tec"] },
  { key: "harvesters", name: "Harvesters International Christian Centre", abbr: "Harvesters", aliases: ["hicc"] },
  { key: "trinityhouse", name: "Trinity House", abbr: "Trinity House", aliases: [] },
  { key: "fountainoflife", name: "Fountain of Life Church", abbr: "Fountain of Life", aliases: [] },
  { key: "latterrain", name: "Latter Rain Assembly", abbr: "LRA", aliases: ["latter rain"] },
  { key: "sotsc", name: "Sword of the Spirit Ministries", abbr: "Sword of the Spirit", aliases: [] },
  { key: "omegafire", name: "Omega Fire Ministries", abbr: "OFM", aliases: ["omega fire"] },
  { key: "kingdomlife", name: "The Kingdom Life Assembly", abbr: "Kingdom Life", aliases: [] },
  { key: "christholy", name: "Christ Holy Church International", abbr: "CHCI", aliases: ["christ holy church", "odozi obodo"] },
  { key: "qua_iboe", name: "Mercy Ministries (Qua Iboe Church)", abbr: "Qua Iboe", aliases: ["united evangelical church", "uec"] },
  { key: "pentecostal_other", name: "Other Pentecostal / Non-denominational", abbr: "Non-denominational", aliases: ["pentecostal", "non denominational", "nondenominational"] },
  // Global
  { key: "orthodox", name: "Orthodox Church", abbr: "Orthodox", aliases: ["eastern orthodox"] },
  { key: "hillsong", name: "Hillsong Church", abbr: "Hillsong", aliases: [] },
];

function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9&]+/g, " ").trim();
}

export function searchDenominations(query: string, limit = 6): Denomination[] {
  const q = norm(query);
  if (!q) return DENOMINATIONS.slice(0, limit);
  const scored = DENOMINATIONS.map((d) => {
    const fields = [d.abbr, d.name, ...d.aliases].map(norm);
    let score = 0;
    for (const f of fields) {
      if (f === q) score = Math.max(score, 100);
      else if (f.startsWith(q)) score = Math.max(score, 60);
      else if (f.includes(q)) score = Math.max(score, 30);
    }
    return { d, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.d);
}

/** Resolve free text (abbreviation OR full name) to a known denomination, if any. */
export function resolveDenomination(input: string): Denomination | null {
  const q = norm(input);
  if (!q) return null;
  return (
    DENOMINATIONS.find((d) => [d.abbr, d.name, d.key, ...d.aliases].map(norm).includes(q)) ?? null
  );
}

/** Build a custom denomination entry for churches not in our list. */
export function customDenomination(input: string): Denomination {
  const clean = input.trim().replace(/\s+/g, " ").slice(0, 60);
  const key = "x-" + norm(clean).replace(/&/g, "and").replace(/\s+/g, "-").slice(0, 50);
  return { key, name: clean, abbr: clean, aliases: [] };
}
