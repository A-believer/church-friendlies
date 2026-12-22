import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { supportClickerCount } from "@/lib/admin-firestore";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try {
    return NextResponse.json({ uniqueClickers: await supportClickerCount() }, { headers });
  } catch {
    return NextResponse.json({ error: "Support statistics are temporarily unavailable." }, { status: 503, headers });
  }
}
