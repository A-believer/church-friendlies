import { weeklyReport } from "@/lib/weekly-leaderboard";
import { weekId, weekStart, WEEK_MS } from "@/lib/weekly-season";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    const key = new URL(request.url).searchParams.get("church");
    const current = await weeklyReport();
    const publicChurches = (report: typeof current) => report.churches.map(({ key, name, points }) => ({ key, name, points }));
    const church = key && /^[a-zA-Z0-9_-]{1,60}$/.test(key) ? current.churches.find(c => c.key === key) : undefined;
    const rank = church ? current.churches.findIndex(c => c.points === church.points) + 1 : 0;
    const endsAt = new Date(weekStart() + WEEK_MS).toISOString();
    const churchStanding = church ? { rank, points: church.points, leading: rank === 1 } : null;
    if (key !== null) return Response.json({ endsAt, churchStanding }, { headers });
    const previous = await weeklyReport(weekId(weekStart() - WEEK_MS));
    const top = previous.churches[0]?.points;
    return Response.json({
      week: current.week, endsAt,
      churches: publicChurches(current).slice(0, 10),
      previous: { week: previous.week, leaders: publicChurches(previous).filter(c => c.points === top) },
    }, { headers });
  } catch {
    return Response.json({ error: "Weekly standings are temporarily unavailable." }, { status: 503, headers });
  }
}
