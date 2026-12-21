import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/admin-auth";
import { markVisitorPlayed } from "@/lib/admin-firestore";
import { verifiedPlayer } from "@/lib/player-auth";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (typeof body?.browserId !== "string" || typeof body?.activityId !== "string") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  try {
    const uid = await verifiedPlayer(request);
    if (!uid) return NextResponse.json({ error: "Invalid session." }, { status: 401 });
    await markVisitorPlayed(body.browserId, body.activityId, uid, new Date().toISOString().slice(0, 10));
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Could not record play." }, { status: 503 }); }
}
