import { NextResponse } from "next/server";
import { isAdmin, sameOrigin } from "@/lib/admin-auth";
import { managedQuestions, saveManagedQuestion } from "@/lib/question-store";

const headers = { "Cache-Control": "no-store" };
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try { return NextResponse.json({ questions: await managedQuestions() }, { headers }); }
  catch { return NextResponse.json({ error: "Could not load the question bank. Check Firestore admin access." }, { status: 503, headers }); }
}

async function mutate(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  if (!sameOrigin(request)) return NextResponse.json({ error: "Forbidden." }, { status: 403, headers });
  const body = await request.json().catch(() => null);
  if (!body || !["create", "edit", "delete", "restore"].includes(body.action)
    || (body.action !== "create" && (typeof body.id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(body.id))))
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers });
  try {
    return NextResponse.json(await saveManagedQuestion(body), { headers });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    const known = /^(Enter a question|Question not found|This question changed|Activity changed|Invalid question ID|Restore this question|Each level needs)/.test(message);
    return NextResponse.json({ error: known ? message : "Could not save the question. Check Firestore access." },
      { status: known ? (/changed/.test(message) ? 409 : 400) : 503, headers });
  }
}

export const POST = mutate;
