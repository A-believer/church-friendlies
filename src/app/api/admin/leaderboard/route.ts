import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { adminStandings, isStandingKey, adminBoard } from "@/lib/admin-firestore";
import { weeklyReport } from "@/lib/weekly-leaderboard";
import { validWeek, weekId } from "@/lib/weekly-season";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  const params = new URL(request.url).searchParams;
  const country = params.get("country") ?? "";
  const board = params.get("board");
  const week = params.get("week");
  if (board !== null && !isStandingKey(board)) {
    return NextResponse.json({ error: "Invalid leaderboard." }, { status: 400, headers });
  }
  if (country.length > 80) {
    return NextResponse.json({ error: "Invalid country." }, { status: 400, headers });
  }
  if (week !== null && (!validWeek(week) || week > weekId())) {
    return NextResponse.json({ error: "Invalid week." }, { status: 400, headers });
  }
  try {
    if (week !== null) {
      const report = await weeklyReport(week);
      const churches = report.churches.filter(entry => !country || entry.key === country || entry.name === country);
      let previousPoints: number | null = null;
      let rank = 0;
      const entries = churches.map((entry, index) => {
        if (entry.points !== previousPoints) rank = index + 1;
        previousPoints = entry.points;
        return { key: entry.key, name: entry.name, points: entry.points, rank };
      });
      return NextResponse.json({ entries }, { headers });
    }
    if (board !== null && isStandingKey(board)) return NextResponse.json({ entries: await adminBoard(board, country) }, { headers });
    return NextResponse.json(await adminStandings(country), { headers });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load leaderboard." }, { status: 503, headers });
  }
}

