import Link from "next/link";
import { bibleLibrary } from "@/lib/bible-library";
import StoryHeader from "./StoryHeader";
import TrailArt from "./TrailArt";
import { StoryIcon } from "./StoryNavigation";
import { stories } from "@/lib/story-library";
export function LibraryHome() {
  return <div className="story-mode story-shell">
    <StoryHeader title="Scripture Trails" description="Explore the Bible, discover its stories, and test your knowledge." back="/" art="trails"/>
    <div className="trail-testaments">{bibleLibrary.map((t,i) => <Link key={t.title} href={`/story/testament/${i === 0 ? "old" : "new"}`} className="trail-card">
      <TrailArt kind={i === 0 ? "old" : "new"}/><div className="trail-card-copy"><h2>{t.title}</h2>
      <p>{t.sections.reduce((a,s) => a+s.books.length,0)} books · {t.sections.length} sections</p>
      <span className="trail-go">{t.sections.some(s => s.books.some(b => stories.some(x => x.title === b))) ? "Explore" : "Coming soon · Browse"} <StoryIcon name="arrow" size={18}/></span></div></Link>)}</div>
    <p className="trail-availability-note">All 66 books are ready to play. Complete each section to unlock the next one.</p>
  </div>;
}

