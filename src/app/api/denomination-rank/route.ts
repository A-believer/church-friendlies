import { NextResponse } from "next/server";
import { privateDenominationRank } from "@/lib/admin-firestore";
import { verifiedPlayer } from "@/lib/player-auth";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    const uid = await verifiedPlayer(request);
    if (!uid) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
    return NextResponse.json(await privateDenominationRank(uid), { headers });
  } catch {
    return NextResponse.json({ error: "Rank unavailable." }, { status: 503, headers });
  }
}
