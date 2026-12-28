import { Suspense } from "react";
import { notFound } from "next/navigation";
import { bibleLibrary } from "@/lib/bible-library";
import StoryHeader from "@/components/StoryHeader";
import { TestamentSections } from "@/components/StorySectionNavigation";
export function generateStaticParams() { return [{slug:"old"},{slug:"new"}]; }
async function TestamentContent({params}:{params:Promise<{slug:string}>}) {
  const {slug} = await params;
  if (slug !== "old" && slug !== "new") notFound();
  const t = bibleLibrary[slug === "old" ? 0 : 1];
  return <div className="story-mode story-shell"><StoryHeader title={t.title} description="Complete every story in a section to unlock the next section." back="/story"/>
    <TestamentSections testament={t}/>
  </div>;
}
export default function Page({params}:{params:Promise<{slug:string}>}) {
  return <Suspense fallback={<p role="status">Loading Scripture Trails…</p>}><TestamentContent params={params}/></Suspense>;
}

