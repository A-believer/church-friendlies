import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/admin-auth";
import { markVisitorPlayed } from "@/lib/admin-firestore";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const body = await request.json().catch(() => null);
  if (!token || !apiKey || typeof body?.browserId !== "string" || typeof body?.activityId !== "string") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  try {
    const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token }), cache: "no-store",
    });
    if (!response.ok) return NextResponse.json({ error: "Invalid session." }, { status: 401 });
    const data = await response.json() as { users?: { localId?: string }[] };
    const uid = data.users?.[0]?.localId;
    if (!uid) return NextResponse.json({ error: "Invalid session." }, { status: 401 });
    await markVisitorPlayed(body.browserId, body.activityId, uid, new Date().toISOString().slice(0, 10));
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Could not record play." }, { status: 503 }); }
}
