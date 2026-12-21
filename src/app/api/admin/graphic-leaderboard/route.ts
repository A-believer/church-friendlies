import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { graphicLeaderboard, isStandingKey } from "@/lib/admin-firestore";
import { COUNTRIES } from "@/lib/locations";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  const params = new URL(request.url).searchParams;
  const board = params.get("board") ?? "all";
  const country = params.get("country") ?? "";
  if (!isStandingKey(board) || (country && country !== "Unknown" && !COUNTRIES.includes(country))) {
    return NextResponse.json({ error: "Invalid selection." }, { status: 400, headers });
  }
  try {
    return NextResponse.json({ entries: (await graphicLeaderboard(board, country)).slice(0, 10) }, { headers });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load the leaderboard." }, { status: 503, headers });
  }
}
