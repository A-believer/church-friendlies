"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { storyScenes } from "@/lib/genesis-stories";
import { stories } from "@/lib/story-library";
import { librarySlug, sectionSlug } from "@/lib/story-navigation";
import { bibleLibrary } from "@/lib/bible-library";
import { bibleBookName } from "@/lib/bible/book-names";
import { bookLock } from "@/lib/story-unlocks";
import { emptyStoryProgress, masteryPercent, readStoryProgress, reviewDue, STORY_STORAGE, type StoryProgress } from "@/lib/story-progress";
import { LEVELS, LEVEL_INFO, type Difficulty } from "@/lib/questions";
import { useStorySync } from "@/lib/use-story-sync";
import StoryChallenge from "./StoryChallenge";
import TrailArt from "./TrailArt";
import StoryDialog from "./StoryDialog";
import BiblePassage from "./BiblePassage";
import { StoryIcon } from "./StoryNavigation";
import TopBar from "./TopBar";
import DifficultyArt from "./DifficultyArt";

type Screen = "overview" | "summary" | "quiz" | "result";
const today = () => new Date().toISOString().slice(0,10);
export default function StoryMode({ bookId, storyId }: { bookId: string; storyId?: string }) {
  const { language, t } = useLanguage();
  const book = stories.find(s => s.id === bookId)!;
  const index = Math.max(0, book.chapters.findIndex(c => c.id === storyId));
  const chapter = book.chapters[index];
  const bookPath = `/story/book/${librarySlug(book.title)}`;
  const reference = (item: typeof chapter) => `${bibleBookName(item.book ?? book.title, language)} ${item.start === item.end ? item.start : `${item.start}–${item.end}`}`;
  const section = bibleLibrary.flatMap((testament) => testament.sections.map((item) => ({ ...item, testament: testament.title })))
    .find((item) => item.books.includes(book.title));
  const sectionPath = section ? `/story/section/${sectionSlug(section.title, section.testament)}` : "/story";
  const [progress, setProgress] = useState<StoryProgress | null>(null);
  const sync = useStorySync(progress, setProgress);
  const [screen, setScreen] = useState<Screen>(storyId ? "summary" : "overview");
  const [modal, setModal] = useState<"passage" | "difficulty" | null>(null);
  const [level, setLevel] = useState<Difficulty>("easy");
  const [score, setScore] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);
  const [saveError, setSaveError] = useState(false);
  const done = progress?.completed[book.id] ?? [];
  useEffect(() => {
    let saved = emptyStoryProgress();
    try { saved = readStoryProgress(localStorage.getItem(STORY_STORAGE)); } catch {}
    // Hydrate device progress before enabling stories.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(saved);
  }, []);
  function start(next: Difficulty) {
    setLevel(next); setScore(0); setEarnedXp(0); setModal(null); setScreen("quiz");
  }
  function finish(score: number, xp: number) {
    if (!progress || score < 4) return;
    setScore(score); setEarnedXp(xp);
    const completed = [...done];
    if (index === completed.length) completed.push(score === 5);
    const key = `${book.id}:${index}`;
    const next: StoryProgress = { ...progress, active: book.id,
      completed: { ...progress.completed, [book.id]: completed },
      cursor: { ...progress.cursor, [book.id]: { chapter: Math.min(completed.length, book.chapters.length-1), beat: 0 } },
      reviews: { ...progress.reviews, [key]: { day: today(), correct: score === 5 } } };
    setProgress(next);
    try {
      localStorage.setItem(STORY_STORAGE,JSON.stringify(next));
      window.dispatchEvent(new Event("scripture-progress-change"));
      setSaveError(false);
    } catch { setSaveError(true); }
    setScreen("result");
  }
  if (!progress) return <p role="status">Loading stories…</p>;
  const locked = bookLock(book.title, progress);
  if (locked) return <div className="story-mode story-overview"><h2>{t("Section locked")}</h2>
    <p>{t("Complete every story in {0} to unlock {1}.").replace("{0}", locked.lockedBy.title).replace("{1}", locked.testament.sections.find(s => s.books.includes(book.title))?.title ?? "")}</p>
    <Link className="story-primary" href={`/story/section/${sectionSlug(locked.lockedBy.title, locked.testament.title)}`}>{t("Continue {0}").replace("{0}", locked.lockedBy.title)} <StoryIcon name="arrow" size={18}/></Link>
  </div>;
  if (storyId && index > done.length) return <div className="story-mode"><p>Complete the previous story to unlock this one.</p><Link href={bookPath} className="story-quiet">Back to {book.title}</Link></div>;
  return <div className="story-mode trail-book-page">
    <TopBar title={screen === "overview" ? book.title : screen === "summary" ? chapter.title : "Story challenge"}
      backHref={screen === "overview" ? sectionPath : bookPath}
      onBack={screen === "quiz" ? () => setScreen("summary") : undefined}/>
    {saveError && <p role="alert">Device saving failed. Keep this page open.</p>}
    {screen === "overview" ? <>
      <header className="trail-book-overview"><TrailArt kind="book" name={book.title}/><div>
        <h2>Book overview</h2><p>{book.theme}</p>
        <strong>{done.length} of {book.chapters.length} stories completed</strong>
        <div className="story-meter" role="progressbar" aria-label="Stories completed" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={book.chapters.length}>
          <span style={{width:`${masteryPercent(progress,book.id,book.chapters.length)}%`}}/></div>
      </div></header>
      <section className="trail-story-list"><h2>Stories & lessons</h2><div className="trail-story-grid">
        {book.chapters.map((c,i) => {
          const content = <><TrailArt kind="story" name={`${book.title} ${c.start}`}/><div className="trail-card-copy">
            <span className="story-kicker">Story {i+1} · {i < done.length ? "Completed" : i === done.length ? "Ready" : "Locked"}</span>
            <h3>{c.title}</h3><p>{reference(c)}</p></div></>;
          return i <= done.length ? <Link key={c.id} className="trail-card" href={`${bookPath}/${c.id}`}>{content}</Link> :
            <div className="trail-card trail-unavailable" key={c.id}>{content}</div>;
        })}
      </div></section>
    </> : <>
      {screen === "summary" ? <section className="trail-summary">
        <TrailArt kind="story" name={`${book.title} ${chapter.start}`}/>
        <div className="trail-summary-copy"><span className="story-kicker">Story {index+1} · {book.title}</span>
          <h2>Story summary</h2><p>{chapter.theme}</p><p>{storyScenes(chapter)[0].passage}</p>
          <button className="story-quiet" onClick={() => setModal("passage")}><StoryIcon name="book" size={19}/> {t("Read {0}").replace("{0}", reference(chapter))}</button>
          <button className="story-primary" onClick={() => setModal("difficulty")}>Take challenge <StoryIcon name="arrow" size={18}/></button>
        </div>
      </section> : screen === "quiz" ? <StoryChallenge bookId={book.id} index={index} level={level}
        onComplete={finish} onRetry={() => { setScreen("summary"); setModal("difficulty"); }}/> :
      <section className="story-overview"><h2>Story complete</h2><p>{score}/5 correct · {chapter.title}</p>
        <strong className="story-xp-earned">+{earnedXp} XP earned</strong>
        {index+1 < book.chapters.length && <Link className="story-primary" href={`${bookPath}/${book.chapters[index+1].id}`}>Next story →</Link>}
        <Link className="story-quiet" href={bookPath}>Book overview</Link>
      </section>}
    </>}
    {modal === "passage" && <BiblePassage book={book.title} start={chapter.start} end={chapter.end} close={() => setModal(null)}/>}
    {modal === "difficulty" && <StoryDialog title="Choose difficulty" close={() => setModal(null)}>
      <p className="trail-dialog-description">Choose a level. Higher difficulties earn more XP per correct answer.</p>
      <div className="trail-difficulty-list">{LEVELS.map(l => <button key={l} className={`trail-difficulty-option difficulty-${l}`} onClick={() => start(l)}>
        <span className="trail-difficulty-icon"><DifficultyArt level={l}/></span>
        <span className="trail-difficulty-copy"><strong>{LEVEL_INFO[l].name}</strong><small>{LEVEL_INFO[l].description}</small></span>
        <StoryIcon name="arrow" size={18}/></button>)}</div>
    </StoryDialog>}
    {(sync.status.includes("failed") || sync.status.includes("Offline")) && <button className="story-text-link" onClick={sync.retry}>Retry sync</button>}
    {storyId && reviewDue(progress,book.id,index,today()) && screen === "summary" && <span className="story-kicker">Review available</span>}
  </div>;
}

