import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { livePlayers } from "@/lib/admin-firestore";


export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try {
    return NextResponse.json(await livePlayers(), { headers });
  } catch {
    return NextResponse.json({ error: "Live activity unavailable." }, { status: 503, headers });
  }
}
