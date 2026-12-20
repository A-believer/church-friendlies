import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { listPlayers } from "@/lib/admin-firestore";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try {
    return NextResponse.json(await listPlayers(new URL(request.url).searchParams.get("pageToken") ?? ""), { headers });
  } catch {
    return NextResponse.json({ error: "Could not load players." }, { status: 503, headers });
  }
}
