import { bibleLibrary, type BibleSection, type Testament } from "./bible-library";
import { stories } from "./story-library";
import type { StoryProgress } from "./story-progress";

export function isSectionComplete(section: BibleSection, progress: StoryProgress) {
  return section.books.every((title) => {
    const story = stories.find((item) => item.title === title);
    return Boolean(story && (progress.completed[story.id]?.length ?? 0) >= story.chapters.length);
  });
}

export function firstIncompletePreviousSection(testament: Testament, sectionIndex: number, progress: StoryProgress) {
  return testament.sections.slice(0, sectionIndex).find((section) => !isSectionComplete(section, progress));
}

export function bookLock(bookTitle: string, progress: StoryProgress) {
  const testament = bibleLibrary.find((item) => item.sections.some((section) => section.books.includes(bookTitle)));
  if (!testament) return null;
  const sectionIndex = testament.sections.findIndex((section) => section.books.includes(bookTitle));
  const lockedBy = firstIncompletePreviousSection(testament, sectionIndex, progress);
  return lockedBy ? { testament, lockedBy } : null;
}
