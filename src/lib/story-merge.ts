import { readStoryProgress, type StoryProgress } from "./story-progress";
import { stories } from "./story-library";

// Merge completed chapters monotonically across devices. Cursor conflicts favor
// the furthest chapter and beat, so an older device cannot erase progress.
export function mergeStoryProgress(a: StoryProgress, b: StoryProgress): StoryProgress {
  const result = readStoryProgress(JSON.stringify(a));
  for (const story of stories) {
    const left = result.completed[story.id] ?? [];
    const right = b.completed[story.id] ?? [];
    result.completed[story.id] = Array.from({ length: Math.max(left.length, right.length) },
      (_, i) => Boolean(left[i] || right[i]));
    const x = result.cursor[story.id], y = b.cursor[story.id];
    if (y && (!x || y.chapter > x.chapter || (y.chapter === x.chapter && y.beat > x.beat))) result.cursor[story.id] = y;
  }
  for (const [key, value] of Object.entries(b.reviews)) {
    const old = result.reviews[key];
    if (!old || value.day > old.day || (value.day === old.day && value.correct)) result.reviews[key] = value;
  }
  result.active = b.active ?? result.active;
  return readStoryProgress(JSON.stringify(result));
}
