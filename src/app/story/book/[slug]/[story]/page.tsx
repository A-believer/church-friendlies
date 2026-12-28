import { Suspense } from "react";
import { notFound } from "next/navigation";
import { stories } from "@/lib/story-library";
import { librarySlug } from "@/lib/story-navigation";
import StoryMode from "@/components/StoryMode";
export function generateStaticParams() {
  return stories.flatMap(b => b.chapters.map(c => ({slug:librarySlug(b.title),story:c.id})));
}
async function StoryContent({params}:{params:Promise<{slug:string;story:string}>}) {
  const {slug,story} = await params;
  const book = stories.find(b => librarySlug(b.title) === slug);
  if (!book || !book.chapters.some(c => c.id === story)) notFound();
  return <StoryMode key={story} bookId={book.id} storyId={story}/>;
}
export default function Page({params}:{params:Promise<{slug:string;story:string}>}) {
  return <Suspense fallback={<p role="status">Loading story…</p>}><StoryContent params={params}/></Suspense>;
}

