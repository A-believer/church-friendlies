import { stories } from "./story-library";
import { storyScenes } from "./genesis-stories";

export type StoryProgress = {
  version: 2;
  active: string | null;
  // Each completed chapter records whether its first answer was correct.
  completed: Record<string, boolean[]>;
  cursor: Record<string, { chapter: number; beat: number }>;
  reviews: Record<string, { day: string; correct: boolean }>;
};
export const STORY_STORAGE = "churchfriendlies.story.v1";
export const emptyStoryProgress = (): StoryProgress => ({ version: 2, active: null, completed: {}, cursor: {}, reviews: {} });

export function readStoryProgress(raw: string | null): StoryProgress {
  const clean = emptyStoryProgress();
  try {
    const data = JSON.parse(raw ?? "null") as (Omit<Partial<StoryProgress>, "version"> & { version?: number }) | null;
    if (!data || (data.version !== 1 && data.version !== 2)) return clean;
    for (const story of stories) {
      const legacy = data.version === 1 && story.id === "genesis";
      const oldDone = data.completed?.[story.id];
      const done = legacy && Array.isArray(oldDone)
        ? story.chapters.filter(c => c.end <= oldDone.length).map(c => oldDone.slice(c.start - 1, c.end).every(Boolean))
        : oldDone;
      if (Array.isArray(done)) {
        const valid: boolean[] = [];
        for (const value of done.slice(0, story.chapters.length)) {
          if (typeof value !== "boolean") break;
          valid.push(value);
        }
        clean.completed[story.id] = valid;
      }
      let cursor = data.cursor?.[story.id];
      if (legacy && cursor && Number.isInteger(cursor.chapter)) {
        const index = story.chapters.findIndex(c => c.start <= cursor!.chapter + 1 && c.end >= cursor!.chapter + 1);
        cursor = index < 0 ? undefined : { chapter: index, beat: (cursor.chapter + 1 - story.chapters[index].start) * 2 };
      }
      const max = Math.min(clean.completed[story.id]?.length ?? 0, story.chapters.length - 1);
      if (cursor && Number.isInteger(cursor.chapter) && cursor.chapter >= 0 && cursor.chapter <= max &&
          Number.isInteger(cursor.beat) && cursor.beat >= 0 && cursor.beat <= storyScenes(story.chapters[cursor.chapter]).length * 2) {
        clean.cursor[story.id] = { chapter: cursor.chapter, beat: cursor.beat };
      }
      story.chapters.forEach((_, index) => {
        if (legacy) return;
        const key = `${story.id}:${index}`;
        const review = data.reviews?.[key];
        if (review && /^\d{4}-\d{2}-\d{2}$/.test(review.day) && typeof review.correct === "boolean" &&
            index < (clean.completed[story.id]?.length ?? 0)) clean.reviews[key] = review;
      });
    }
    if (stories.some(s => s.id === data.active)) clean.active = data.active!;
  } catch { /* Ignore malformed or unavailable saved data. */ }
  return clean;
}

export function masteryPercent(progress: StoryProgress, storyId: string, total: number) {
  const done = progress.completed[storyId] ?? [];
  // Completion contributes 60%, first-try recall 25%, and a later review 15%.
  const first = done.filter(Boolean).length;
  const reviewed = done.filter((_, i) => progress.reviews[`${storyId}:${i}`]?.correct).length;
  return Math.round((done.length * .6 + first * .25 + reviewed * .15) / total * 100);
}

export function reviewDue(progress: StoryProgress, storyId: string, index: number, today: string) {
  const review = progress.reviews[`${storyId}:${index}`];
  return index < (progress.completed[storyId]?.length ?? 0) && (!review || review.day < today);
}
