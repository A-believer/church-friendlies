import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { validDay, visitorReport } from "@/lib/admin-firestore";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  const params = new URL(request.url).searchParams;
  const day = params.get("day") ?? new Date().toISOString().slice(0, 10);
  const played = params.get("played") ?? "";
  if (!validDay(day) || !["", "played", "not-played"].includes(played)) return NextResponse.json({ error: "Choose a valid date and filter." }, { status: 400, headers });
  try {
    return NextResponse.json(await visitorReport(day, params.get("pageToken") ?? "", (params.get("search") ?? "").trim().slice(0, 100), played), { headers });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load visitor statistics." }, { status: 503, headers });
  }
}
