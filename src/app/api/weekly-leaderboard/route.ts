import { weeklyReport } from "@/lib/weekly-leaderboard";
import { graphicLeaderboard } from "@/lib/admin-firestore";
import { validWeek, weekId, WEEK_MS } from "@/lib/weekly-season";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    const params = new URL(request.url).searchParams;
    if (params.get("view") === "all-time") {
      const entries = await graphicLeaderboard("all");
      return Response.json({ entries: entries.map(({ key, name, points, rank }) => ({ key, name, points, rank })) }, { headers });
    }
    const key = params.get("church");
    const requestedWeek = params.get("week");
    const selectedWeek = weekId();
    if ((requestedWeek !== null && requestedWeek !== selectedWeek) || !validWeek(selectedWeek)) {
      return Response.json({ error: "Invalid week." }, { status: 400, headers });
    }
    const current = await weeklyReport(selectedWeek);
    const publicChurches = (report: typeof current) => report.churches.map(({ key, name, points }) => ({ key, name, points }));
    const church = key && /^[a-zA-Z0-9_-]{1,60}$/.test(key) ? current.churches.find(c => c.key === key) : undefined;
    const rank = church ? current.churches.findIndex(c => c.points === church.points) + 1 : 0;
    const endsAt = new Date(Date.parse(selectedWeek + "T00:00:00Z") + WEEK_MS).toISOString();
    const churchStanding = church ? { rank, points: church.points, leading: rank === 1 } : null;
    if (key !== null) return Response.json({ endsAt, churchStanding }, { headers });
    return Response.json({
      week: current.week, endsAt,
      churches: publicChurches(current).slice(0, 10),
    }, { headers });
  } catch {
    return Response.json({ error: "Weekly standings are temporarily unavailable." }, { status: 503, headers });
  }
}
