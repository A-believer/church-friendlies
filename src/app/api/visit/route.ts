import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/admin-auth";
import { recordVisit } from "@/lib/admin-firestore";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (typeof body?.browserId !== "string" || body.browserId.length !== 36) {
    return NextResponse.json({ error: "Invalid visit." }, { status: 400 });
  }
  try {
    await recordVisit(body.browserId, new Date().toISOString().slice(0, 10), typeof body.sessionId === "string" ? body.sessionId : undefined);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Visit could not be recorded." }, { status: 503 });
  }
}
