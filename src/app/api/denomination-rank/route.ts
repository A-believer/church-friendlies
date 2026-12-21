import { NextResponse } from "next/server";
import { privateDenominationRank } from "@/lib/admin-firestore";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!token || !apiKey) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try {
    const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token }), cache: "no-store",
    });
    if (!response.ok) return NextResponse.json({ error: "Invalid session." }, { status: 401, headers });
    const data = await response.json() as { users?: { localId?: string }[] };
    const uid = data.users?.[0]?.localId;
    if (!uid) return NextResponse.json({ error: "Invalid session." }, { status: 401, headers });
    return NextResponse.json(await privateDenominationRank(uid), { headers });
  } catch {
    return NextResponse.json({ error: "Rank unavailable." }, { status: 503, headers });
  }
}
