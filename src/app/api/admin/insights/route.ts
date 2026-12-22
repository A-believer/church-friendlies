import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { playerInsights, tableInsights } from "@/lib/admin-insights";
import { adminLiveFeed } from "@/lib/admin-live-feed";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  const params = new URL(request.url).searchParams;
  const kind = params.get("kind") ?? "players";
  try {
    if (kind === "live") return NextResponse.json(await adminLiveFeed(), { headers });
    if (kind === "periods") return NextResponse.json(await playerInsights(), { headers });
    if (kind !== "players" && kind !== "activities") return NextResponse.json({ error: "Invalid view." }, { status: 400, headers });
    return NextResponse.json(await tableInsights(kind, params), { headers });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load insights." }, { status: 503, headers });
  }
}
