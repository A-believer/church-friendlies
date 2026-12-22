import { timingSafeEqual, createHash } from "node:crypto";
import { finalizeWeek } from "@/lib/weekly-leaderboard";
import { weekId, weekStart, WEEK_MS } from "@/lib/weekly-season";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const hash = (value: string) => createHash("sha256").update(value).digest();
  if (!secret || !timingSafeEqual(hash(request.headers.get("authorization") ?? ""), hash(`Bearer ${secret}`))) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  try {
    const report = await finalizeWeek(weekId(weekStart() - WEEK_MS));
    return Response.json({ week: report.week, finalized: true });
  } catch {
    return Response.json({ error: "Weekly finalization failed." }, { status: 503 });
  }
}
