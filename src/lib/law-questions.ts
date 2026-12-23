import { stories } from "./story-library";
import { genesisReference, genesisStories, storyScenes, studyConnections } from "./genesis-stories";
import { storyQuestions, type StoryQuestion } from "./story-mode-questions";
import type { Difficulty } from "./questions";

export function lawQuestions(bookId: string, index: number, level: Difficulty): StoryQuestion[] {
  const book = stories.find(s => s.id === bookId)!;
  const chapter = book.chapters[index];
  const scene = storyScenes(chapter)[0];
  const others = book.chapters.filter((_, i) => i !== index);
  const distract = (values: string[], correct: string, n: number) => {
    const unique = [...new Set(values.filter(v => v !== correct))];
    const wrong = [0, 1, 2].map(i => unique[(index * 3 + n + i) % unique.length]);
    const options = [correct, ...wrong];
    const shift = (index + n) % 4;
    return { options: [...options.slice(shift), ...options.slice(0, shift)], correct: (4 - shift) % 4 };
  };
  const refs = others.map(c => genesisReference(c));
  const events = others.map(c => storyScenes(c)[0].passage);
  const lessons = others.map(c => c.theme);
  const make = (prompt: string, answer: string, pool: string[], explanation: string, n: number): StoryQuestion =>
    ({ prompt, ...distract(pool, answer, n), explanation });
  let first: StoryQuestion[] = [];
  if (bookId === "genesis") {
    const scenes = genesisStories.flatMap(story => storyScenes(story));
    const pools = [
      scenes.map(s => s.passage), scenes.map(s => s.insight), scenes.map(s => s.reference),
      genesisStories.map(s => s.theme), studyConnections.map(c => c[0]), studyConnections.map(c => c[1]),
    ];
    first = storyQuestions(index, level).map(q => {
      const pool = pools.find(values => q.options.every(option => values.includes(option)));
      const extra = (pool ?? events).find(v => !q.options.includes(v));
      return { ...q, options: [...q.options, extra!], correct: q.correct };
    });
  } else {
    const ref = genesisReference(chapter);
    const titles = others.map(c => c.title);
    switch (level) {
      case "easy":
        first = [make(`What happens in ${ref}?`, scene.passage, events, chapter.theme, 0),
          make(`Which story is found in ${ref}?`, chapter.title, titles, scene.passage, 1),
          make(`Where does this account appear? “${scene.passage}”`, ref, refs, chapter.theme, 2)];
        break;
      case "medium":
        first = [make(`Which passage describes “${scene.passage}”?`, ref, refs, chapter.theme, 0),
          make(`Which account belongs to “${chapter.title}”?`, scene.passage, events, ref, 1),
          make(`Which theme accompanies ${ref}?`, chapter.theme, lessons, scene.passage, 2)];
        break;
      case "apologist":
        first = [make(`Which observation is supported by ${ref}?`, chapter.theme, lessons, scene.passage, 0),
          make(`Which event supports this observation? “${chapter.theme}”`, scene.passage, events, ref, 1),
          make(`Which passage provides evidence for “${chapter.theme}”?`, ref, refs, scene.passage, 2)];
        break;
      case "hard":
        first = [make(`Which theme best connects the material in “${chapter.title}”?`, chapter.theme, lessons, ref, 0),
          make(`Which event supplies evidence for the theme in ${ref}?`, scene.passage, events, chapter.theme, 1),
          make(`Which textual reference supports “${chapter.theme}”?`, ref, refs, scene.passage, 2)];
        break;
      case "expert":
        first = [make(`Which synthesis best explains the significance of ${ref}?`, chapter.theme, lessons, scene.passage, 0),
          make(`Which account grounds this interpretation? “${chapter.theme}”`, scene.passage, events, ref, 1),
          make(`Which reference should be examined to evaluate “${chapter.title}”?`, ref, refs, chapter.theme, 2)];
        break;
    }
  }
  return [...first,
    make(`Which theme connects the material in ${genesisReference(chapter)}?`, chapter.theme, lessons, scene.passage, 3),
    make(`Which event best supports “${chapter.theme}”?`, scene.passage, events, genesisReference(chapter), 4),
  ];
}
