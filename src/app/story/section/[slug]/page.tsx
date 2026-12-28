import { Suspense } from "react";
import { notFound } from "next/navigation";
import { bibleLibrary } from "@/lib/bible-library";
import { stories } from "@/lib/story-library";
import { sectionSlug } from "@/lib/story-navigation";
import StoryHeader from "@/components/StoryHeader";
import { SectionBooks } from "@/components/StorySectionNavigation";
const sections = bibleLibrary.flatMap((t,i) => t.sections.map(s => ({...s, testament:t.title, parent:i === 0 ? "old" : "new", slug:sectionSlug(s.title,t.title)})));
export function generateStaticParams() { return sections.map(s => ({slug:s.slug})); }
async function SectionContent({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params;
  const s = sections.find(s => s.slug === slug);
  if (!s) notFound();
  const t = bibleLibrary.find((item) => item.title === s.testament)!;
  const complete = s.books.every((book) => stories.some((item) => item.title === book));
  return <div className="story-mode story-shell"><StoryHeader title={s.title} description={complete ? "Finish every story in this section to unlock the next one." : "This section is coming soon. Browse its books below."} back={`/story/testament/${s.parent}`} art="section"/>
    <SectionBooks section={s} testament={t}/></div>;
}
export default function Page({params}:{params:Promise<{slug:string}>}) {
  return <Suspense fallback={<p role="status">Loading section…</p>}><SectionContent params={params}/></Suspense>;
}

