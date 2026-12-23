import Link from "next/link";
import { notFound } from "next/navigation";
import { bibleLibrary } from "@/lib/bible-library";
import { sectionSlug } from "@/lib/story-navigation";
import StoryHeader from "@/components/StoryHeader";
import TrailArt from "@/components/TrailArt";
import { stories } from "@/lib/story-library";
export function generateStaticParams() { return [{slug:"old"},{slug:"new"}]; }
export default async function Page({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params;
  if (slug !== "old" && slug !== "new") notFound();
  const t = bibleLibrary[slug === "old" ? 0 : 1];
  return <div className="story-mode story-shell"><StoryHeader title={t.title} description="Choose a section to explore its books." back="/story"/>
    <div className="trail-testaments">{t.sections.map(s => <Link className="trail-card" key={s.title} href={`/story/section/${sectionSlug(s.title,t.title)}`}>
      <TrailArt kind="section" name={s.title}/><div className="trail-card-copy"><h2>{s.title}</h2><p>{s.books.length} books</p>
        <span className="trail-availability">{s.books.some(b => stories.some(x => x.title === b)) ? "Ready to play" : "Coming soon"}</span>
      </div></Link>)}</div>
  </div>;
}

