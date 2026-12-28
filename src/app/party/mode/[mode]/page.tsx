import { Suspense } from "react";
import { notFound } from "next/navigation";
import PartyPage from "../../page";

const modes = new Set(["quickfire", "team-rally", "crown"]);

async function PartyModeContent({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (!modes.has(mode)) notFound();
  return <PartyPage initialMode={mode as "quickfire" | "team-rally" | "crown"} />;
}

export default function PartyModePage({ params }: { params: Promise<{ mode: string }> }) {
  return <Suspense fallback={<p role="status">Loading party mode…</p>}><PartyModeContent params={params} /></Suspense>;
}
