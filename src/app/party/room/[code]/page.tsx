import { Suspense } from "react";
import PartyPage from "../../page";

async function PartyRoomContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <PartyPage initialRoomCode={code} />;
}

export default function PartyRoomPage({ params }: { params: Promise<{ code: string }> }) {
  return <Suspense fallback={<p role="status">Opening party room…</p>}><PartyRoomContent params={params} /></Suspense>;
}
