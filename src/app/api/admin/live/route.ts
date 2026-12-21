import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { livePlayers } from "@/lib/admin-firestore";


export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try {
    return NextResponse.json(await livePlayers(), { headers });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Live activity unavailable." }, { status: 503, headers });
  }
}
