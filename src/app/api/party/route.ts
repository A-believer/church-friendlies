import { verifiedPlayer } from "@/lib/player-auth";
import { createParty, getPartyState, joinParty, PartyError, partyAction } from "@/lib/party-security";

const headers = { "Cache-Control": "no-store" };

async function bodyOf(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new PartyError(400, "JSON required.");
  const reader = request.body?.getReader();
  if (!reader) throw new PartyError(400, "Body required.");
  const chunks: Uint8Array[] = []; let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4096) { await reader.cancel(); throw new PartyError(413, "Request too large."); }
    chunks.push(value);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value as Record<string, unknown>;
  } catch { throw new PartyError(400, "Invalid JSON."); }
}

export async function POST(request: Request) {
  try {
    if (request.headers.get("sec-fetch-site") === "cross-site") throw new PartyError(403, "Invalid request.");
    if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON || !process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
      throw new PartyError(503, "Secure party rooms are unavailable.");
    }
    const uid = await verifiedPlayer(request);
    if (!uid) throw new PartyError(401, "Sign in to play party mode.");
    const body = await bodyOf(request);
    let result: unknown;
    if (body.action === "create") result = await createParty(uid, body.name, body.mode, body.level);
    else if (body.action === "join") result = await joinParty(uid, body.code, body.name);
    else if (body.action === "state") result = await getPartyState(uid, body.code);
    else result = await partyAction(uid, body.code, body.action, body);
    return Response.json(result, { headers });
  } catch (error) {
    if (error instanceof PartyError) return Response.json({ error: error.message }, { status: error.status, headers });
    if (error instanceof Error && /Activity changed/.test(error.message)) return Response.json({ error: "The room changed. Please retry." }, { status: 409, headers });
    return Response.json({ error: "Party service unavailable. Please try again." }, { status: 503, headers });
  }
}
