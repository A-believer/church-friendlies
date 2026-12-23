import Link from "next/link";
import { notFound } from "next/navigation";
import { bibleLibrary } from "@/lib/bible-library";
import { librarySlug, sectionSlug } from "@/lib/story-navigation";
import { stories } from "@/lib/story-library";
import StoryHeader from "@/components/StoryHeader";
import TrailArt from "@/components/TrailArt";
const sections = bibleLibrary.flatMap((t,i) => t.sections.map(s => ({...s, testament:t.title, parent:i === 0 ? "old" : "new", slug:sectionSlug(s.title,t.title)})));
export function generateStaticParams() { return sections.map(s => ({slug:s.slug})); }
export default async function Page({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params;
  const s = sections.find(s => s.slug === slug);
  if (!s) notFound();
  return <div className="story-mode story-shell"><StoryHeader title={s.title} description={s.books.some(b => stories.some(x => x.title === b)) ? `Explore the books of the ${s.testament} in order.` : "This section is coming soon. Browse its books below."} back={`/story/testament/${s.parent}`} art="section"/>
    <div className="trail-testaments">{s.books.map((book,i) => {
      const available = stories.some(x => x.title === book);
      const content = <><TrailArt kind="book" name={book}/><div className="trail-card-copy"><h2>{book}</h2><p>Book {i+1}</p><span className="trail-availability">{available ? "Ready to play" : "Coming soon"}</span></div></>;
      return available ? <Link className="trail-card" href={`/story/book/${librarySlug(book)}`} key={book}>{content}</Link> :
        <div className="trail-card trail-unavailable" key={book}>{content}</div>;
    })}</div></div>;
}

