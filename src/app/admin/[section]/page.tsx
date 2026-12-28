import { Suspense } from "react";
import AdminPage from "../page";
import { notFound } from "next/navigation";

const sections = new Set([
  "overview", "stats", "live", "logs", "activities", "leaderboard", "weekly", "denominations",
  "questions", "graphics", "visitors", "players", "progression", "referrals",
]);

async function AdminSectionContent({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!sections.has(section)) notFound();
  return <AdminPage sectionKey={section} />;
}

export default function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  return <Suspense fallback={<p role="status" className="admin-note">Loading admin section…</p>}><AdminSectionContent params={params} /></Suspense>;
}
