import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { validDay, visitorReport } from "@/lib/admin-firestore";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  const params = new URL(request.url).searchParams;
  const day = params.get("day") ?? new Date().toISOString().slice(0, 10);
  if (!validDay(day)) return NextResponse.json({ error: "Choose a valid date." }, { status: 400, headers });
  try {
    return NextResponse.json(await visitorReport(day, params.get("pageToken") ?? ""), { headers });
  } catch {
    return NextResponse.json({ error: "Could not load visitor statistics. Check Firestore access." }, { status: 503, headers });
  }
}
