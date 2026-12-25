import { genesisEpisodes } from "./genesis-episodes";

// Inclusive chapter ranges follow the narrative order. Family lists remain
// attached to the surrounding account.
const arcs: [number, number, string, string][] = [
  [1, 3, "Creation, Eden and the Fall", "Human vocation in Eden gives way to exile after disobedience."],
  [4, 5, "Cain, Abel and Adam’s Descendants", "The family record continues amid violence and death."],
  [6, 9, "Noah, the Ark and the Rainbow", "The covenant after the flood extends to all living creatures."],
  [10, 11, "The Nations and the Tower of Babel", "The scattered nations give way to a family line leading to Abram."],
  [12, 14, "Abram’s Journey and Lot’s Choice", "Abram’s journey combines the promise of blessing with choices about land and wealth."],
  [15, 17, "The Covenant, Hagar and Ishmael", "The promise of descendants develops through covenant, family conflict and new names."],
  [18, 19, "Abraham’s Visitors and the Fate of Sodom", "Abraham’s intercession and Lot’s escape foreground judgment and mercy."],
  [20, 21, "Abimelech, Isaac’s Birth and Hagar’s Departure", "The promised birth occurs alongside difficult questions of family responsibility and care."],
  [22, 22, "Abraham and Isaac on the Mountain", "The test of Abraham ends with a ram provided in Isaac’s place."],
  [23, 24, "Sarah’s Burial and Rebekah at the Well", "A burial place and a marriage connect the next generation to the land and family."],
  [25, 26, "Esau, Jacob and Isaac’s Wells", "The birthright exchange and disputes over wells shape the next generation’s future."],
  [27, 28, "Jacob’s Blessing and the Dream at Bethel", "Jacob receives the blessing through deception, yet the promise is renewed at Bethel."],
  [29, 30, "Jacob, Rachel, Leah and Their Children", "The growth of Jacob’s household unfolds amid rivalry and unequal treatment."],
  [31, 33, "Jacob’s Return and Reunion with Esau", "Jacob’s departure, wrestling and reunion move the story from fear toward reconciliation."],
  [34, 36, "Dinah, the Return to Bethel and Esau’s Family", "Violence at Shechem contrasts with the return to Bethel and the records of the family lines."],
  [37, 37, "Joseph’s Dreams and His Brothers’ Betrayal", "The brothers’ deception of Jacob follows their resentment of Joseph’s favored position."],
  [38, 38, "Judah and Tamar", "Judah’s recognition of his own responsibility changes the account’s moral direction."],
  [39, 40, "Joseph in Potiphar’s House and Prison", "Joseph’s integrity and his interpretation of dreams coexist with unjust imprisonment."],
  [41, 41, "Pharaoh’s Dreams and Joseph’s Rise", "Joseph’s interpretation leads to a plan for storing food before the famine."],
  [42, 44, "The Brothers’ Journeys and the Silver Cup", "Judah’s offer to replace Benjamin contrasts with the earlier sale of Joseph."],
  [45, 47, "Joseph’s Revelation and the Journey to Goshen", "Joseph’s reconciliation with his brothers leads to the family’s settlement in Egypt."],
  [48, 50, "Jacob’s Blessings and Joseph’s Final Promise", "The blessings, burial and Joseph’s final request look toward the family’s future in the land."],
];

export type GenesisStory = {
  id: string; title: string; start: number; end: number; theme: string; book?: string;
  scenes: { chapter: number; title: string; passage: string; insight: string }[];
  passageScenes?: { reference: string; passage: string; insight: string }[];
};
const detailedScenes: Record<number, [string, string, string][]> = {
  22: [
    ["22:1–8", "Abraham sets out with Isaac. Isaac asks where the lamb for the offering is.", "Abraham tells Isaac that God will provide the offering."],
    ["22:9–14", "A messenger stops Abraham. Abraham sees a ram and offers it in Isaac’s place.", "The place is named in remembrance of the Lord’s provision."],
    ["22:15–24", "The promise is reaffirmed, and news of Nahor’s family includes the name Rebekah.", "The family news prepares for the next generation’s story."],
  ],
  37: [
    ["37:1–11", "Jacob gives Joseph a special robe. Joseph’s dreams increase his brothers’ resentment.", "The dreams and their responses introduce the family conflict."],
    ["37:12–28", "Joseph goes to find his brothers. They sell him to traders, and he is taken to Egypt.", "Reuben had hoped to rescue Joseph from the pit."],
    ["37:29–36", "The brothers bring Joseph’s stained robe to Jacob. Jacob mourns, and Joseph is sold to Potiphar.", "The robe that marked Joseph’s favored position becomes part of the deception."],
  ],
  38: [
    ["38:1–11", "Judah’s sons Er and Onan die. Judah tells Tamar to wait for his son Shelah.", "The family obligation remains unresolved."],
    ["38:12–23", "Tamar disguises herself and receives Judah’s seal, cord and staff as a pledge.", "The pledged items later identify the father."],
    ["38:24–30", "Tamar presents the items. Judah acknowledges her greater righteousness, and she bears twins.", "Judah recognizes his failure to give Tamar to Shelah."],
  ],
  41: [
    ["41:1–24", "Pharaoh dreams of cows and grain. His advisers cannot explain the dreams.", "The cupbearer remembers Joseph’s ability to interpret dreams."],
    ["41:25–36", "Joseph explains that seven years of abundance will be followed by seven years of famine.", "Joseph recommends storing grain during the plentiful years."],
    ["41:37–57", "Pharaoh appoints Joseph to oversee preparation. When famine comes, people come to buy grain.", "The interpretation leads to an organized response to the crisis."],
  ],
};
export function storyScenes(story: GenesisStory) {
  if (story.book && story.book !== "Genesis") {
    if (story.passageScenes?.length) return story.passageScenes;
    return [{ reference: genesisReference(story), passage: story.scenes[0].passage, insight: story.scenes[0].insight }];
  }
  const detail = story.start === story.end ? detailedScenes[story.start] : undefined;
  return detail ? detail.map(([ref, passage, insight]) => ({ reference: `Genesis ${ref}`, passage, insight })) :
    story.scenes.map(s => ({ reference: `Genesis ${s.chapter}`, passage: s.passage, insight: s.insight }));
}

// Textual connections used in the higher-level study challenges.
export const studyConnections: [string, string][] = [
  ["Genesis 1:26–28; 3:1–24", "Humanity’s place in creation is followed by disobedience and exile from the garden."],
  ["Genesis 1:26–27; 4:8–10", "Cain’s violence against his brother stands against the earlier account of humanity in God’s image."],
  ["Genesis 1:20–28; 9:8–17", "The covenant with Noah includes the living creatures introduced in the creation account."],
  ["Genesis 9:1; 10:1; 11:1–9", "The nations spread across the earth, while Babel explains the scattering through confused speech."],
  ["Genesis 12:1–3; 13:8–18", "The promise of land frames Abram’s separation from Lot and renewed view of the land."],
  ["Genesis 15:1–6; 16:1–16; 17:15–21", "The promise of descendants unfolds through the stories of Hagar, Ishmael, Sarah and Isaac."],
  ["Genesis 18:22–33; 19:15–29", "Abraham appeals concerning the righteous, and Lot’s escape is linked to God remembering Abraham."],
  ["Genesis 17:15–21; 21:1–21", "Isaac’s birth fulfills the promise to Sarah, while God also hears and provides for Ishmael."],
  ["Genesis 21:1–7; 22:1–19", "The test on the mountain places the promised son at the center of the account."],
  ["Genesis 23:1–20; 24:1–67", "The burial purchase and Rebekah’s journey both concern the family’s future in the promised land."],
  ["Genesis 25:19–34; 26:1–33", "The family’s future is at stake in the birthright exchange and in Isaac’s experience of the land."],
  ["Genesis 27:1–45; 28:10–22", "The blessing obtained through deception is followed by the promise renewed at Bethel."],
  ["Genesis 29:15–30; 30:1–24", "Laban’s treatment of Jacob and the rivalry of the sisters shape the growing household."],
  ["Genesis 31:1–55; 32:1–33:17", "Jacob leaves a strained relationship with Laban and prepares to meet the brother he once feared."],
  ["Genesis 34:1–31; 35:1–15; 36:1–43", "The account moves from violence at Shechem to worship at Bethel and the record of Esau’s family."],
  ["Genesis 37:1–11; 37:12–36", "Joseph’s dreams and favored robe help explain the resentment behind his sale."],
  ["Genesis 38:11–26", "Judah’s identifying items reveal his responsibility for the obligation he withheld from Tamar."],
  ["Genesis 39:7–23; 40:1–23", "Joseph remains unjustly imprisoned even as he serves others and interprets their dreams."],
  ["Genesis 41:25–36; 41:46–57", "Joseph’s interpretation of the dreams leads to storing grain before the famine."],
  ["Genesis 37:26–28; 44:18–34", "Judah, once involved in selling Joseph, now offers to take Benjamin’s place."],
  ["Genesis 45:4–8; 46:1–7; 47:1–12", "Joseph’s disclosure leads to the family’s migration and settlement in Goshen."],
  ["Genesis 48:8–20; 49:1–28; 50:22–26", "The blessings of the family and Joseph’s request about his bones point toward a future beyond Egypt."],
];
export const genesisStories: GenesisStory[] = arcs.map(([start, end, title, theme]) => ({
  id: `genesis-${start}`, title, start, end, theme,
  scenes: genesisEpisodes.slice(start - 1, end).map(([name, passage, insight], i) => ({
    chapter: start + i, title: name, passage, insight,
  })),
}));
export function genesisReference(story: GenesisStory) {
  const book = story.book ?? "Genesis";
  return story.start === story.end ? `${book} ${story.start}` : `${book} ${story.start}–${story.end}`;
}
