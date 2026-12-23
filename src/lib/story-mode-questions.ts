import { genesisStories, genesisReference, storyScenes, studyConnections } from "./genesis-stories";
import type { Difficulty } from "./questions";

export type StoryQuestion = { prompt: string; options: string[]; correct: number; explanation: string };

export function storyQuestions(index: number, level: Difficulty): StoryQuestion[] {
  const story = genesisStories[index];
  const scenes = storyScenes(story);
  const ref = genesisReference(story);
  const other = [genesisStories[(index + 5) % genesisStories.length], genesisStories[(index + 11) % genesisStories.length]];
  const pool = other.flatMap(s => storyScenes(s));
  const connection = studyConnections[index];
  const make = (prompt: string, answer: string, wrong: string[], explanation: string, n: number): StoryQuestion => {
    const distractors = [...new Set(wrong.filter(x => x !== answer))].slice(0, 2);
    const options = [answer, ...distractors];
    const shift = (index + n * 2) % options.length;
    return { prompt, options: [...options.slice(shift), ...options.slice(0, shift)],
      correct: (options.length - shift) % options.length, explanation };
  };
  const a = scenes[0], b = scenes[Math.min(1, scenes.length - 1)], c = scenes[scenes.length - 1];
  const eventOptions = pool.map(s => s.passage);
  const insightOptions = pool.map(s => s.insight);
  const refOptions = pool.map(s => s.reference);
  const themes = other.map(s => s.theme);
  const links = other.map(s => studyConnections[genesisStories.indexOf(s)][1]);
  const references = other.map(s => studyConnections[genesisStories.indexOf(s)][0]);
  switch (level) {
    case "easy":
      return [
        make(`What happens in ${a.reference}?`, a.passage, eventOptions, a.passage, 0),
        make(`Which passage describes this event? “${c.passage}”`, c.reference, refOptions, c.passage, 1),
        make(`Which event belongs to ${ref}?`, b.passage, eventOptions, b.passage, 2),
      ];
    case "medium":
      return [
        make(`Where in the account does this happen? “${a.passage}”`, a.reference, refOptions, a.passage, 0),
        make(`Which observation fits the event in ${b.reference}?`, b.insight, insightOptions, b.passage, 1),
        make(`Which event best describes the closing part of ${ref}?`, c.passage, eventOptions, c.passage, 2),
      ];
    case "apologist":
      return [
        make(`Which observation is supported by ${a.reference}?`, a.insight, insightOptions, a.passage, 0),
        make(`Which event supports this observation? “${b.insight}”`, b.passage, eventOptions, b.reference, 1),
        make(`Which reading is grounded in ${c.reference}?`, c.insight, insightOptions, c.passage, 2),
      ];
    case "hard":
      return [
        make(`Which theme best connects the events in “${story.title}”?`, story.theme, themes, connection[1], 0),
        make(`Which observation supplies evidence for the closing movement of ${ref}?`, c.insight, insightOptions, c.passage, 1),
        make(`Which textual connection develops the theme of “${story.title}”?`, connection[1], links, connection[0], 2),
      ];
    case "expert":
      return [
        make(`Which connection best explains “${story.title}” in its wider Genesis context?`, connection[1], links, connection[0], 0),
        make(`Which set of passages supports this connection? “${connection[1]}”`, connection[0], references, story.theme, 1),
        make(`Which synthesis fits the movement from ${a.reference} to ${c.reference}?`, story.theme, themes, `${a.passage} ${c.passage}`, 2),
      ];
  }
}
