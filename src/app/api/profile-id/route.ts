import { verifiedPlayer } from "@/lib/player-auth";
import { acknowledgeProfileId, createRecoveryKey, GameError, getPlayerIdentity, resumeProfile } from "@/lib/game-security";

export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    if (request.headers.get("sec-fetch-site") === "cross-site" ||
      !request.headers.get("content-type")?.startsWith("application/json")) throw new GameError(400, "Invalid request.");
    const raw = await request.text();
    if (raw.length > 512) throw new GameError(413, "Request too large.");
    let body: { action?: string; id?: unknown; key?: unknown };
    try { body = JSON.parse(raw); } catch { throw new GameError(400, "Invalid request."); }
    if (!body || typeof body !== "object") throw new GameError(400, "Invalid request.");
    if (body.action === "resume") return Response.json(await resumeProfile(body.id, body.key), { headers });
    const uid = await verifiedPlayer(request);
    if (!uid) throw new GameError(401, "Sign in required.");
    if (body.action === "initialize") {
      const identity = await getPlayerIdentity(uid);
      const recovery = await createRecoveryKey(uid);
      return Response.json({ id: identity.gamerId, assigned: identity.assigned, simplified: identity.simplified, key: recovery.key }, { headers });
    }
    if (body.action === "acknowledge") {
      await acknowledgeProfileId(uid);
      return Response.json({ ok: true }, { headers });
    }
    if (body.action === "rotate") {
      const identity = await getPlayerIdentity(uid);
      return Response.json({ id: identity.gamerId, ...await createRecoveryKey(uid, true) }, { headers });
    }
    throw new GameError(400, "Invalid action.");
  } catch (e) {
    if (e instanceof GameError) return Response.json({ error: e.message }, { status: e.status, headers });
    return Response.json({ error: "Profile service unavailable. Please try again." }, { status: 503, headers });
  }
}
