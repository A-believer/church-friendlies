import { weeklyReport } from "@/lib/weekly-leaderboard";
import { weekId, weekStart, WEEK_MS } from "@/lib/weekly-season";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const [current, previous] = await Promise.all([weeklyReport(), weeklyReport(weekId(weekStart() - WEEK_MS))]);
    const publicChurches = (report: typeof current) => report.churches.map(({ key, name, points }) => ({ key, name, points }));
    const top = previous.churches[0]?.points;
    return Response.json({
      week: current.week, endsAt: new Date(weekStart() + WEEK_MS).toISOString(),
      churches: publicChurches(current).slice(0, 10),
      previous: { week: previous.week, leaders: publicChurches(previous).filter(c => c.points === top) },
    }, { headers });
  } catch {
    return Response.json({ error: "Weekly standings are temporarily unavailable." }, { status: 503, headers });
  }
}
