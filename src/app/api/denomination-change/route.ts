import { NextResponse } from "next/server";
import { verifiedPlayer } from "@/lib/player-auth";
import { currentPlayerDenomination, requestDenominationChange } from "@/lib/denomination-requests";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const uid = await verifiedPlayer(request);
  if (!uid) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try { return NextResponse.json({ profile: await currentPlayerDenomination(uid) }, { headers }); }
  catch { return NextResponse.json({ error: "Could not load player profile." }, { status: 503, headers }); }
}

export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (request.headers.get("sec-fetch-site") === "cross-site") return NextResponse.json({ error: "Invalid request." }, { status: 403, headers });
  const uid = await verifiedPlayer(request);
  if (!uid) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try {
    const body = await request.json() as Record<string, unknown>;
    const profile = { toKey: String(body.toKey ?? ""), toName: String(body.toName ?? ""), toAbbr: String(body.toAbbr ?? ""),
      country: String(body.country ?? "Unknown").slice(0, 80), displayName: String(body.displayName ?? "Player").trim().slice(0, 40) || "Player" };
    const result = await requestDenominationChange(uid, profile);
    return NextResponse.json(result, { headers });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not submit denomination request." }, { status: 400, headers });
  }
}
