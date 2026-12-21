import ChallengeScreen from "@/components/ChallengeScreen";
import { Suspense } from "react";

async function ChallengeContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ChallengeScreen id={id} />;
}

export default function ChallengePage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p role="status">Loading challenge…</p>}><ChallengeContent params={params} /></Suspense>;
}
