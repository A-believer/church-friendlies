import { NextResponse } from "next/server";
import { isAdmin, sameOrigin } from "@/lib/admin-auth";
import { decideDenominationRequest, listDenominationRequests } from "@/lib/denomination-requests";

const headers = { "Cache-Control": "no-store" };
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  try { return NextResponse.json({ requests: await listDenominationRequests() }, { headers }); }
  catch { return NextResponse.json({ error: "Could not load denomination requests." }, { status: 503, headers }); }
}
export async function PATCH(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
  if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid request." }, { status: 403, headers });
  try {
    const body = await request.json() as { id?: unknown; decision?: unknown };
    if (typeof body.id !== "string" || (body.decision !== "approved" && body.decision !== "rejected")) throw new Error("Invalid request.");
    await decideDenominationRequest(body.id, body.decision);
    return NextResponse.json({ ok: true }, { headers });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not review request." }, { status: 400, headers }); }
}
