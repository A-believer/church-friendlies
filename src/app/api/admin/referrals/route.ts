import { isAdmin, sameOrigin } from "@/lib/admin-auth";
import { adminReferralAction, adminReferralReport, GameError } from "@/lib/game-security";

const headers = { "Cache-Control": "no-store" };
function failure(error: unknown) {
  if (error instanceof GameError) return Response.json({ error: error.message }, { status: error.status, headers });
  const conflict = error instanceof Error && /Activity changed/.test(error.message);
  return Response.json({ error: conflict ? "Data changed. Refresh and try again." : "Referral administration is unavailable." },
    { status: conflict ? 409 : 503, headers });
}
export async function GET(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: "Sign in required." }, { status: 401, headers });
  try {
    const params = new URL(request.url).searchParams;
    return Response.json(await adminReferralReport(params.get("pageToken") ?? "", params.get("auditToken") ?? "", params.get("search") ?? ""), { headers });
  } catch (e) { return failure(e); }
}
export async function POST(request: Request) {
  if (!sameOrigin(request) || !(await isAdmin())) return Response.json({ error: "Forbidden." }, { status: 403, headers });
  try {
    if (!request.headers.get("content-type")?.startsWith("application/json")) throw new GameError(400, "JSON required.");
    const raw = await request.text();
    if (raw.length > 2048) throw new GameError(413, "Request too large.");
    let body;
    try { body = JSON.parse(raw); } catch { throw new GameError(400, "Invalid JSON."); }
    if (!body || typeof body.action !== "string" || typeof body.reason !== "string" || typeof body.target !== "string")
      throw new GameError(400, "Invalid referral action.");
    await adminReferralAction(body.action, body.target, body.reason.trim(), body.settings);
    return Response.json({ ok: true }, { headers });
  } catch (e) { return failure(e); }
}
