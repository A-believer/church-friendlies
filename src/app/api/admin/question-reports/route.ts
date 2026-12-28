import { NextResponse } from "next/server";
import { isAdmin, sameOrigin } from "@/lib/admin-auth";
import { listQuestionReports, setQuestionReportStatus } from "@/lib/question-reports";

const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try {
    const token = new URL(request.url).searchParams.get("pageToken") ?? "";
    if (token.length > 4096) return NextResponse.json({ error: "Invalid page token." }, { status: 400, headers });
    return NextResponse.json(await listQuestionReports(token), { headers });
  } catch {
    return NextResponse.json({ error: "Could not load question reports. Check Firestore admin access." }, { status: 503, headers });
  }
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  if (!sameOrigin(request)) return NextResponse.json({ error: "Forbidden." }, { status: 403, headers });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string" || typeof body.revision !== "string"
    || !["open", "resolved"].includes(body.status))
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers });
  try {
    await setQuestionReportStatus(body.id, body.revision, body.status);
    return NextResponse.json({ ok: true }, { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const conflict = message.includes("changed") || message.includes("Activity changed");
    return NextResponse.json({ error: conflict ? "This report changed. Refresh and try again." : "Could not update this report." },
      { status: conflict ? 409 : 503, headers });
  }
}
