export interface Denomination {
  key: string;
  name: string;
  abbr: string;
  aliases: string[];
}

/** Nigerian churches & denominations are listed first (prioritised), then global ones. */
export const DENOMINATIONS: Denomination[] = [
  { key: "unaffiliated", name: "No Church Affiliation", abbr: "Unaffiliated", aliases: ["none", "no church", "not part of a church", "unaffiliated"] },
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
  { key: "latterrain", name: "Citadel Global Community Church", abbr: "CGCC", aliases: ["latter rain", "latter rain assembly", "LRA"] },
  { key: "sotsc", name: "Sword of the Spirit Ministries", abbr: "Sword of the Spirit", aliases: [] },
  { key: "omegafire", name: "Omega Fire Ministries", abbr: "OFM", aliases: ["omega fire"] },
  { key: "kingdomlife", name: "The Kingdom Life Assembly", abbr: "Kingdom Life", aliases: [] },
  { key: "christholy", name: "Christ Holy Church International", abbr: "CHCI", aliases: ["christ holy church", "odozi obodo"] },
  { key: "qua_iboe", name: "United Evangelical Church", abbr: "Qua Iboe", aliases: ["qua iboe church", "uec"] },
  { key: "pentecostal_other", name: "Other Pentecostal / Non-denominational", abbr: "Non-denominational", aliases: ["pentecostal", "non denominational", "nondenominational"] },
  // Global
  { key: "orthodox", name: "Orthodox Church", abbr: "Orthodox", aliases: ["eastern orthodox"] },
  { key: "hillsong", name: "Hillsong Church", abbr: "Hillsong", aliases: [] },
];

// Additional African churches and denominations. Keep keys stable once scores exist.
const additional: Array<[string, string, string]> = [
  ["apostolic_faith_ng", "Apostolic Faith Church", "Apostolic Faith"],
  ["trem", "The Redeemed Evangelical Mission", "TREM"],
  ["bible_life", "Bible Life Church", "Bible Life"],
  ["cgm", "Church of God Mission International", "CGMI"],
  ["watchman", "Watchman Catholic Charismatic Renewal Movement", "Watchman"],
  ["christ_deliverance", "Christ Deliverance Church", "CDC"],
  ["household_god", "Household of God Church International Ministries", "Household of God"],
  ["redemption_ministries", "Redemption Ministries", "Redemption"],
  ["scoan", "Synagogue Church of All Nations", "SCOAN"],
  ["word_of_life", "Word of Life Bible Church", "WOLBC"],
  ["gospel_light", "Gospel Light International Ministries", "Gospel Light"],
  ["liberty_foundation", "Liberty Foundation Gospel Ministries", "Liberty Foundation"],
  ["royal_house_grace", "Royal House of Grace International Church", "RHOG"],
  ["family_worship", "Family Worship Centre", "FWC"],
  ["covenant_nation", "The Covenant Nation", "TCN"],
  ["word_aflame", "Word Aflame Family Church", "Word Aflame"],
  ["jos_christian", "Jos Christian Missions International", "JCMI"],
  ["dominion_city", "Dominion City", "Dominion City"],
  ["transforming_church", "The Transforming Church", "TTC"],
  ["celebration_int", "Celebration Church International", "CCI"],
  ["streams_joy", "Streams of Joy International", "Streams of Joy"],
  ["champions_royal", "Champions Royal Assembly", "CRA"],
  ["christ_family", "Christ Family Assembly Churches", "CFA"],
  ["christian_praying", "Christian Praying Assembly", "CPA"],
  ["divine_hand", "Divine Hand of God Prophetic Ministry", "Divine Hand"],
  ["god_first", "God First Ministry", "God First"],
  ["house_freedom", "House of Freedom", "This Present House"],
  ["koinonia", "Koinonia Global", "Koinonia"],
  ["holy_ghost_intervention", "Mountain of Holy Ghost Intervention and Deliverance Ministry", "MHGIDM"],
  ["omega_power", "Omega Power Ministries", "OPM"],
  ["christ_mercyland", "Christ Mercyland Deliverance Ministry", "CMDM"],
  ["power_pentecostal", "Power Pentecostal Church", "Power Pentecostal"],
  ["lords_chosen", "The Lord’s Chosen Charismatic Revival Movement", "The Lord’s Chosen"],
  ["throneroom", "Throneroom Ministry", "Throneroom"],
  ["native_baptist", "Native Baptist Church", "Native Baptist"],
  ["african_church", "The African Church", "African Church"],
  ["christ_army", "Christ Army Church", "Christ Army"],
  ["church_lord", "Church of the Lord Prayer Fellowship Worldwide", "Aladura"],
  ["holy_flock", "Holy Flock of Christ", "Holy Flock"],
  ["churches_christ_ng", "Churches of Christ in Nigeria", "COC Nigeria"],
  ["prayerful_apostolic", "Prayerful Apostolic Church", "Gboran"],
  ["gospel_baptist", "Gospel Baptist Conference", "GBC Nigeria"],
  ["salem_gospel", "Salem Gospel Mission International", "Salem Gospel"],
  ["reformed_christ_for_nations", "Reformed Church of Christ for Nations", "RCCN"],
  ["gospel_apostolic", "Gospel Apostolic Church", "GAC"],
  ["united_christ_nations", "United Church of Christ in Nations", "UCCN"],
  ["universal_reformed", "Universal Reformed Christian Church", "NKST"],
  ["evangelical_reformed", "Evangelical Reformed Church of Christ", "ERCC"],
  ["brethren_nigeria", "Church of the Brethren in Nigeria", "EYN"],
  ["lutheran_nigeria", "Lutheran Church of Nigeria", "LCN"],
  ["christian_reformed_ng", "Christian Reformed Church of Nigeria", "CRCN"],
  ["nigeria_reformed", "Nigeria Reformed Church", "NRC"],
  ["gods_kingdom", "God’s Kingdom Society", "GKS"],
  ["brotherhood_cross", "Brotherhood of the Cross and Star", "BCS"],
  ["divine_love", "Divine Love Gospel Church", "DLGC"],
  ["bible_missionary", "Bible Missionary Church", "Bible Missionary"],
  ["central_africa_presbyterian", "Church of Central Africa Presbyterian", "CCAP"],
  ["province_central_africa", "Church of the Province of Central Africa", "CPCA"],
  ["churchofpentecost", "Church of Pentecost", "CoP"],
  ["nac", "New Apostolic Church", "NAC"],
  ["ecg_ghana", "Evangelical Church of Ghana", "ECG Ghana"],
  ["epc_ghana", "Evangelical Presbyterian Church of Ghana", "EPC Ghana"],
  ["pc_ghana", "Presbyterian Church of Ghana", "PCG"],
  ["methodist_ghana", "The Methodist Church Ghana", "Methodist Ghana"],
  ["baptist_ghana", "Ghana Baptist Convention", "GBC"],
  ["ame", "African Methodist Episcopal Church", "AME"],
  ["amez", "African Methodist Episcopal Zion Church", "AME Zion"],
  ["cme", "Christian Methodist Episcopal Church", "CME"],
  ["salvation_army", "The Salvation Army", "Salvation Army"],
  ["eden_revival", "Eden Revival Church", "Eden Revival"],
  ["ghana_mennonite", "Ghana Mennonite Church", "Ghana Mennonite"],
  ["greek_orthodox", "Greek Orthodox Church", "Greek Orthodox"],
  ["christ_evangelical_mission", "Christ Evangelical Mission", "CEM"],
  ["restoration_christian", "Restoration Christian Church", "RCC"],
  ["legon_interdenominational", "Legon Interdenominational Church", "Legon Church"],
  ["accra_ridge", "Accra Ridge Church", "Accra Ridge"],
  ["tema_joint", "Tema Joint Church", "Tema Joint"],
  ["teshie_nungua", "Teshie/Nungua United Church", "Teshie/Nungua"],
  ["atomic_hills", "Atomic Hills United Church", "Atomic Hills"],
  ["ghana_police", "Ghana Police Church", "Ghana Police"],
  ["nigritian_episcopal", "Nigritian Episcopal Church", "NEC"],
  ["african_faith_tabernacle", "African Faith Tabernacle Church", "AFTC"],
  ["army_cross", "Army of the Cross of Christ", "ACC"],
  ["divine_healers", "Divine Healers Church", "DHC"],
  ["musama", "Musama Disco Christo Church", "MDCC"],
  ["church_of_christ", "Church of Christ", "Church of Christ"],
  ["christian_church", "Christian Church", "Christian Church"],
  ["christ_spiritual", "Church of Christ Spiritual Movement", "CCSM"],
  ["apostolic_divine", "Apostolic Divine Church", "ADC"],
  ["bethesda", "Bethesda Church Mission", "Bethesda"],
  ["united_pentecostal", "United Pentecostal Church", "UPC"],
  ["apostolic_reformed", "Apostolic Reformed Church", "ARC"],
  ["good_news_sim", "Good News Churches", "Good News"],
  ["nazarene", "Church of the Nazarene", "Nazarene"],
  ["church_god_cleveland", "Church of God (Cleveland)", "COG Cleveland"],
  ["church_god_anderson", "Church of God (Anderson)", "COG Anderson"],
  ["bethany", "Bethany Church Mission", "Bethany"],
  ["open_bible", "Open Bible Standard Church", "Open Bible"],
  ["church_god_prophecy", "Church of God of Prophecy", "COGOP"],
  ["twelve_apostles", "Twelve Apostles Church of Ghana", "Twelve Apostles"],
  ["aipca", "African Independent Pentecostal Church of Africa", "AIPCA"],
  ["african_orthodox_kenya", "African Orthodox Church of Kenya", "African Orthodox Kenya"],
  ["accs_kenya", "African Christian Churches and Schools", "ACCS"],
  ["full_gospel_kenya", "Full Gospel Churches of Kenya", "FGCK"],
  ["church_god_east_africa", "Church of God in East Africa", "COGEA"],
  ["reformed_east_africa", "Reformed Church of East Africa", "RCEA"],
  ["pcea", "Presbyterian Church of East Africa", "PCEA"],
  ["anglican_kenya", "Anglican Church of Kenya", "ACK"],
  ["methodist_kenya", "Methodist Church in Kenya", "MCK"],
  ["friends_kenya", "Friends Church Kenya", "Quakers Kenya"],
  ["ak_oraha", "African Israel Nineveh Church", "AINC"],
  ["anglican_southern", "Anglican Church of Southern Africa", "ACSA"],
  ["afm_south_africa", "Apostolic Faith Mission of South Africa", "AFM SA"],
  ["zion_christian", "Zion Christian Church", "ZCC"],
  ["urcsa", "Uniting Reformed Church in Southern Africa", "URCSA"],
  ["drc", "Dutch Reformed Church", "DRC"],
  ["elhns", "Evangelical Lutheran Church in Southern Africa", "ELCSA"],
  ["rhema", "Rhema Bible Church", "Rhema"],
  ["ipc", "International Pentecost Holiness Church", "IPHC"],
  ["zion_methodist", "African Methodist Episcopal Church of Southern Africa", "AME Southern Africa"],
  ["protestant_kinshasa", "Church of Christ in Congo", "ECC"],
  ["kimbanguist", "Kimbanguist Church", "Kimbanguist"],
  ["cecu", "Church of Uganda", "COU"],
  ["anglican_rwanda", "Anglican Church of Rwanda", "EAR"],
  ["lutheran_ghana", "Evangelical Lutheran Church of Ghana", "ELCG"],
];
DENOMINATIONS.push(...additional.map(([key, name, abbr]) => ({ key, name, abbr, aliases: [] })));

function norm(s: string) {
  return s.toLowerCase().replace(/[^\p{L}\p{N}&]+/gu, " ").trim();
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
  const slug = clean.toLowerCase().replace(/[^a-z0-9&]+/g, " ").trim().replace(/&/g, "and").replace(/\s+/g, "-").slice(0, 50);
  let hash = 2166136261;
  for (const char of clean.toLowerCase()) hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619) >>> 0;
  const suffix = /[^\x00-\x7f]/u.test(norm(clean)) ? `-${hash.toString(36)}` : "";
  const key = "x-" + (slug || "church") + suffix;
  return { key, name: clean, abbr: clean, aliases: [] };
}
