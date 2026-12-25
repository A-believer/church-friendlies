import PartyPage from "../../page";

export default async function PartyRoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <PartyPage initialRoomCode={code} />;
}
