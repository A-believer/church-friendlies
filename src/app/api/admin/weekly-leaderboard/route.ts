import { isAdmin } from "@/lib/admin-auth";
import { playerNames, weeklyReport } from "@/lib/weekly-leaderboard";
import { validWeek, weekId } from "@/lib/weekly-season";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return Response.json({ error: "Sign in required." }, { status: 401, headers });
  const week = new URL(request.url).searchParams.get("week") ?? weekId();
  if (!validWeek(week) || week > weekId()) return Response.json({ error: "Invalid week." }, { status: 400, headers });
  try {
    const report = await weeklyReport(week);
    return Response.json({ report, names: await playerNames(report) }, { headers });
  } catch {
    return Response.json({ error: "Could not load weekly monitoring." }, { status: 503, headers });
  }
}
