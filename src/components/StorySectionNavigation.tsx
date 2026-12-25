"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { type BibleSection, type Testament } from "@/lib/bible-library";
import { librarySlug, sectionSlug } from "@/lib/story-navigation";
import { stories } from "@/lib/story-library";
import { emptyStoryProgress, readStoryProgress, STORY_STORAGE, type StoryProgress } from "@/lib/story-progress";
import { firstIncompletePreviousSection, isSectionComplete } from "@/lib/story-unlocks";
import TrailArt from "@/components/TrailArt";
import { StoryIcon } from "@/components/StoryNavigation";

function useSavedProgress() {
  const [progress, setProgress] = useState<StoryProgress | null>(null);
  useEffect(() => {
    const read = () => {
      try { setProgress(readStoryProgress(localStorage.getItem(STORY_STORAGE))); }
      catch { setProgress(emptyStoryProgress()); }
    };
    read();
    window.addEventListener("storage", read);
    window.addEventListener("scripture-progress-change", read);
    return () => {
      window.removeEventListener("storage", read);
      window.removeEventListener("scripture-progress-change", read);
    };
  }, []);
  return progress;
}

export function TestamentSections({ testament }: { testament: Testament }) {
  const progress = useSavedProgress();
  const { t } = useLanguage();
  return <div className="trail-testaments">{testament.sections.map((section, index) => {
    const available = section.books.every((book) => stories.some((story) => story.title === book));
    const lockedBy = progress ? firstIncompletePreviousSection(testament, index, progress) : null;
    const complete = progress ? isSectionComplete(section, progress) : false;
    const href = `/story/section/${sectionSlug(section.title, testament.title)}`;
    const content = <><TrailArt kind="section" name={section.title}/><div className="trail-card-copy"><h2>{section.title}</h2><p>{section.books.length} books</p>
      <span className="trail-availability">{!progress ? t("Loading progress…") : !available ? t("Coming soon") : lockedBy ? t("Locked · Finish {0}").replace("{0}", lockedBy.title) : complete ? t("Completed") : t("Ready to play")}</span>
    </div></>;
    return progress && available && !lockedBy
      ? <Link className="trail-card" key={section.title} href={href}>{content}</Link>
      : <div className="trail-card trail-unavailable" key={section.title} aria-disabled="true">{content}</div>;
  })}</div>;
}

export function SectionBooks({ section, testament }: { section: BibleSection; testament: Testament }) {
  const progress = useSavedProgress();
  const { t } = useLanguage();
  const sectionIndex = testament.sections.findIndex((item) => item.title === section.title);
  const lockedBy = progress ? firstIncompletePreviousSection(testament, sectionIndex, progress) : null;
  if (!progress) return <p role="status">Loading progress…</p>;
  if (lockedBy) {
    return <div className="story-overview"><h2>{t("Section locked")}</h2>
      <p>{t("Complete every story in {0} to unlock {1}.").replace("{0}", lockedBy.title).replace("{1}", section.title)}</p>
      <Link className="story-primary" href={`/story/section/${sectionSlug(lockedBy.title, testament.title)}`}>{t("Continue {0}").replace("{0}", lockedBy.title)} <StoryIcon name="arrow" size={18}/></Link>
      <Link className="story-quiet" href={`/story/testament/${testament.title === "Old Testament" ? "old" : "new"}`}>{t("All sections")}</Link>
    </div>;
  }
  return <div className="trail-testaments">{section.books.map((book, index) => {
    const story = stories.find((item) => item.title === book);
    const done = story ? progress.completed[story.id]?.length ?? 0 : 0;
    const complete = Boolean(story && done >= story.chapters.length);
    const content = <><TrailArt kind="book" name={book}/><div className="trail-card-copy"><h2>{book}</h2><p>Book {index + 1}</p>
      <span className="trail-availability">{!story ? t("Coming soon") : complete ? t("Completed") : done ? t("{0} of {1} stories complete").replace("{0}", String(done)).replace("{1}", String(story.chapters.length)) : t("Ready to play")}</span></div></>;
    return story ? <Link className="trail-card" href={`/story/book/${librarySlug(book)}`} key={book}>{content}</Link>
      : <div className="trail-card trail-unavailable" key={book}>{content}</div>;
  })}</div>;
}

