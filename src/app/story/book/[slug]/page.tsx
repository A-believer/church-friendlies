import { Suspense } from "react";
import { notFound } from "next/navigation";
import { bibleLibrary } from "@/lib/bible-library";
import { librarySlug } from "@/lib/story-navigation";
import { stories } from "@/lib/story-library";
import StoryMode from "@/components/StoryMode";
const books = bibleLibrary.flatMap(t => t.sections.flatMap(s => s.books));
export function generateStaticParams() { return books.map(b => ({slug:librarySlug(b)})); }
async function BookContent({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params;
  const story = stories.find(b => librarySlug(b.title) === slug);
  if (!story) notFound();
  return <StoryMode bookId={story.id}/>;
}
export default function Page({params}:{params:Promise<{slug:string}>}) {
  return <Suspense fallback={<p role="status">Loading book…</p>}><BookContent params={params}/></Suspense>;
}

