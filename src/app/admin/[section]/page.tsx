import AdminPage from "../page";
import { notFound } from "next/navigation";

const sections = new Set([
  "overview", "stats", "live", "logs", "activities", "leaderboard", "weekly",
  "questions", "graphics", "visitors", "players", "progression", "referrals",
]);

export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!sections.has(section)) notFound();
  return <AdminPage sectionKey={section} />;
}
