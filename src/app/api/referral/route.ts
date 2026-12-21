import { verifiedPlayer, playerCreatedAt } from "@/lib/player-auth";
import { claimReferral, GameError, getPlayerIdentity } from "@/lib/game-security";

const headers = { "Cache-Control": "no-store" };
export async function POST(request: Request) {
  try {
    if (request.headers.get("sec-fetch-site") === "cross-site") throw new GameError(403, "Invalid request.");
    if (!request.headers.get("content-type")?.startsWith("application/json")) throw new GameError(400, "JSON required.");
    const raw = await request.text();
    if (raw.length > 512) throw new GameError(413, "Request too large.");
    let body: { action?: string; code?: unknown };
    try { body = JSON.parse(raw); } catch { throw new GameError(400, "Invalid JSON."); }
    const uid = await verifiedPlayer(request);
    if (!uid) throw new GameError(401, "Sign in required.");
    if (body?.action === "get") return Response.json(await getPlayerIdentity(uid), { headers });
    if (body?.action === "claim") {
      const created = await playerCreatedAt(request, uid);
      return Response.json(await claimReferral(uid, body.code, created), { headers });
    }
    throw new GameError(400, "Invalid action.");
  } catch (e) {
    if (e instanceof GameError) return Response.json({ error: e.message }, { status: e.status, headers });
    return Response.json({ error: "Referral service unavailable. Please try again." }, { status: 503, headers });
  }
}
