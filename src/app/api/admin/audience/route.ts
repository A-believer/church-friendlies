import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { audienceTotals } from "@/lib/admin-firestore";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try {
    return NextResponse.json(await audienceTotals(), { headers });
  } catch {
    return NextResponse.json({ error: "Could not load audience statistics." }, { status: 503, headers });
  }
}
