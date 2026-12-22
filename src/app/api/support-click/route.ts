import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/admin-auth";
import { recordSupportClick } from "@/lib/admin-firestore";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (typeof body?.browserId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.browserId)) {
    return NextResponse.json({ error: "Invalid browser ID." }, { status: 400 });
  }
  try {
    await recordSupportClick(body.browserId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Click could not be recorded." }, { status: 503 });
  }
}
