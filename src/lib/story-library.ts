import { genesisStories, type GenesisStory } from "./genesis-stories";
import { lawContent } from "./law-content";

export type StoryScene = "pasture" | "desert" | "prison" | "palace" | "river" | "bush" | "sea" | "mountain" | "valley" | "city";
export type Chapter = GenesisStory & { scene: StoryScene };
export type Story = { id: string; title: string; region: string; theme: string; chapters: Chapter[] };

const sceneFor = (chapter: number): StoryScene => {
  if (chapter <= 3) return "pasture";
  if (chapter <= 9) return chapter <= 5 ? "valley" : "sea";
  if (chapter <= 11) return "city";
  if (chapter <= 26) return "desert";
  if (chapter <= 36) return "mountain";
  if (chapter === 39 || chapter === 40) return "prison";
  return chapter >= 41 ? "palace" : "desert";
};

// Other books appear in the library navigation as upcoming.
export const stories: Story[] = [{
  id: "genesis", title: "Genesis", region: "Law (Pentateuch / Torah)",
  theme: "Beginnings, covenant and family",
  chapters: genesisStories.map(story => ({ ...story, scene: sceneFor(story.start) })),
}, ...Object.entries(lawContent).map(([title, content]): Story => ({
  id: title.toLowerCase(), title, region: "Law (Pentateuch / Torah)", theme: content.description,
  chapters: content.episodes.map(e => ({
    id: `${title.toLowerCase()}-${e.start}`, book: title, title: e.title, start: e.start, end: e.end,
    theme: e.lesson, scene: title === "Exodus" ? "sea" : title === "Leviticus" ? "city" : "desert",
    scenes: [{ chapter: e.start, title: e.title, passage: e.summary, insight: e.lesson }],
  })),
}))];
