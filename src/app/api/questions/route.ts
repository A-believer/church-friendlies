import { NextResponse } from "next/server";
import { connection } from "next/server";
import { managedQuestions } from "@/lib/question-store";
import { QUESTIONS } from "@/lib/questions";

export async function GET() {
  await connection();
  const headers = { "Cache-Control": "no-store" };
  // Local installations without Firestore admin credentials can still play the built-in bank.
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) return NextResponse.json({ questions: QUESTIONS }, { headers });
  try {
    const bank = await managedQuestions();
    const questions = bank.filter(q => !q.deleted).map(({ id, difficulty, question, options, reference }) =>
      ({ id, difficulty, question, options, reference }));
    return NextResponse.json({ questions }, { headers });
  } catch {
    return NextResponse.json({ error: "Questions are temporarily unavailable." }, { status: 503, headers });
  }
}
