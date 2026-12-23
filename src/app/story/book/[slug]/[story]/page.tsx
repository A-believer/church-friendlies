import { notFound } from "next/navigation";
import { stories } from "@/lib/story-library";
import { librarySlug } from "@/lib/story-navigation";
import StoryMode from "@/components/StoryMode";
export function generateStaticParams() {
  return stories.flatMap(b => b.chapters.map(c => ({slug:librarySlug(b.title),story:c.id})));
}
export default async function Page({params}:{params:Promise<{slug:string;story:string}>}) {
  const {slug,story} = await params;
  const book = stories.find(b => librarySlug(b.title) === slug);
  if (!book || !book.chapters.some(c => c.id === story)) notFound();
  return <StoryMode key={story} bookId={book.id} storyId={story}/>;
}

