import { notFound } from "next/navigation";
import PartyPage from "../../page";

const modes = new Set(["quickfire", "team-rally", "crown"]);

export default async function PartyModePage({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (!modes.has(mode)) notFound();
  return <PartyPage initialMode={mode as "quickfire" | "team-rally" | "crown"} />;
}
