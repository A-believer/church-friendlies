import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { adminStandings, isStandingKey, adminBoard } from "@/lib/admin-firestore";
import { COUNTRIES } from "@/lib/locations";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  const params = new URL(request.url).searchParams;
  const country = params.get("country") ?? "";
  const board = params.get("board");
  if (board !== null && !isStandingKey(board)) {
    return NextResponse.json({ error: "Invalid leaderboard." }, { status: 400, headers });
  }
  if (country && country !== "Unknown" && !COUNTRIES.includes(country)) {
    return NextResponse.json({ error: "Invalid country." }, { status: 400, headers });
  }
  try {
    if (board !== null && isStandingKey(board)) return NextResponse.json({ entries: await adminBoard(board, country) }, { headers });
    return NextResponse.json(await adminStandings(country), { headers });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load leaderboard." }, { status: 503, headers });
  }
}

