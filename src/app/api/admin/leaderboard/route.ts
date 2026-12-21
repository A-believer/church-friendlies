import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { adminLeaderboard } from "@/lib/admin-firestore";
import { COUNTRIES } from "@/lib/locations";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  const country = new URL(request.url).searchParams.get("country") ?? "";
  if (country && country !== "Unknown" && !COUNTRIES.includes(country)) {
    return NextResponse.json({ error: "Invalid country." }, { status: 400, headers });
  }
  try {
    return NextResponse.json(await adminLeaderboard(country), { headers });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load leaderboard." }, { status: 503, headers });
  }
}
