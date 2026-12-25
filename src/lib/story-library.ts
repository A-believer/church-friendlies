import { genesisStories, type GenesisStory } from "./genesis-stories";
import { lawContent } from "./law-content";
import { historyContent } from "./history-content";
import { gospelContent } from "./gospel-content";
import { poetryWisdomContent, propheticContent } from "./poetry-prophets-content";
import { letterContent } from "./letter-content";
import { revelationContent } from "./revelation-content";

export type StoryScene = "pasture" | "desert" | "prison" | "palace" | "river" | "bush" | "sea" | "mountain" | "valley" | "city";
export type Chapter = GenesisStory & { scene: StoryScene };
export type Story = { id: string; title: string; region: string; theme: string; chapters: Chapter[] };
type EpisodeContent = { start: number; end: number; title: string; summary?: string; lesson?: string; scenes?: { reference: string; passage: string; insight: string }[] };
type BookContent = { description: string; episodes: EpisodeContent[] };

const sceneFor = (chapter: number): StoryScene => {
  if (chapter <= 3) return "pasture";
  if (chapter <= 9) return chapter <= 5 ? "valley" : "sea";
  if (chapter <= 11) return "city";
  if (chapter <= 26) return "desert";
  if (chapter <= 36) return "mountain";
  if (chapter === 39 || chapter === 40) return "prison";
  return chapter >= 41 ? "palace" : "desert";
};

// Book content below drives the same story, passage and challenge flow across sections.
const allBookContent = { ...lawContent, ...historyContent, ...gospelContent, ...poetryWisdomContent, ...propheticContent, ...letterContent, ...revelationContent } as unknown as Record<string, BookContent>;
const inBooks = (books: Record<string, unknown>, title: string) => Object.hasOwn(books, title);
export const stories: Story[] = [{
  id: "genesis", title: "Genesis", region: "Law (Pentateuch / Torah)",
  theme: "Beginnings, covenant and family",
  chapters: genesisStories.map(story => ({ ...story, scene: sceneFor(story.start) })),
}, ...Object.entries(allBookContent).map(([title, content]): Story => ({
  id: title.toLowerCase(), title,
  region: inBooks(gospelContent, title) ? "Gospels" : inBooks(historyContent, title) ? "History" : inBooks(poetryWisdomContent, title) ? "Poetry & Wisdom" : ["Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel"].includes(title) ? "Major Prophets" : inBooks(propheticContent, title) ? "Minor Prophets" : inBooks(letterContent, title) ? "Letters (Epistles)" : inBooks(revelationContent, title) ? "Apocalyptic / Prophecy" : "Law (Pentateuch / Torah)",
  theme: content.description,
  chapters: content.episodes.map(e => ({
    id: `${title.toLowerCase()}-${e.start}`, book: title, title: e.title, start: e.start, end: e.end,
    theme: e.lesson ?? e.scenes?.[0]?.insight ?? e.title, scene: (title === "Exodus" ? "sea" : title === "Leviticus" ? "city" : "desert") as StoryScene,
    scenes: [{ chapter: e.start, title: e.title, passage: e.summary ?? e.scenes?.[0]?.passage ?? e.title, insight: e.lesson ?? e.scenes?.[0]?.insight ?? e.title }],
    passageScenes: e.scenes,
  })),
}))];
