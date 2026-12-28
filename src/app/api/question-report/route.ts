import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/admin-auth";
import { createQuestionReport, REPORT_REASONS, type ReportReason } from "@/lib/question-reports";

const headers = { "Cache-Control": "no-store" };
const recent = new Map<string, number>();

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Forbidden." }, { status: 403, headers });
  const now = Date.now();
  for (const [key, at] of recent) if (now - at > 60_000) recent.delete(key);
  if (recent.size >= 40) return NextResponse.json({ error: "Reports are temporarily busy. Try again shortly." }, { status: 429, headers });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.questionId !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(body.questionId)
    || !REPORT_REASONS.includes(body.reason) || typeof body.note !== "string" || body.note.length > 500)
    return NextResponse.json({ error: "Choose a reason and keep the note under 500 characters." }, { status: 400, headers });
  try {
    const result = await createQuestionReport({ questionId: body.questionId, reason: body.reason as ReportReason, note: body.note.trim() });
    recent.set(result.id, now);
    return NextResponse.json(result, { status: 201, headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: message === "Question not found." ? message : "Could not send the report. Try again later." },
      { status: message === "Question not found." ? 404 : 503, headers });
  }
}
