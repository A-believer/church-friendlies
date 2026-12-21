import { GameError, startRound, answerRound, finishRound, resumeRound } from "@/lib/game-security";

const headers = { "Cache-Control": "no-store" };

async function authenticated(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9._-]+)$/)?.[1];
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!token || !key) throw new GameError(401, "Sign in required.");
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(key)}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token }),
    cache: "no-store", signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new GameError(401, "Invalid session.");
  const data = await res.json() as { users?: { localId?: string; disabled?: boolean }[] };
  if (!data.users?.[0]?.localId || data.users[0].disabled) throw new GameError(401, "Invalid session.");
  return data.users[0].localId;
}

async function bodyOf(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new GameError(400, "JSON required.");
  const reader = request.body?.getReader();
  if (!reader) throw new GameError(400, "Body required.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4096) { await reader.cancel(); throw new GameError(413, "Request too large."); }
    chunks.push(value);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body;
  } catch { throw new GameError(400, "Invalid JSON."); }
}
export async function POST(request: Request) {
  try {
    if (request.headers.get("sec-fetch-site") === "cross-site") throw new GameError(403, "Invalid request.");
    if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON || !process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
      throw new GameError(503, "Secure games are unavailable.");
    }
    const body = await bodyOf(request);
    const uid = await authenticated(request);
    let result;
    if (body.action === "start") result = await startRound(uid, body.level, body.matchId);
    else if (body.action === "resume") result = await resumeRound(uid, body.roundId);
    else if (body.action === "answer") result = await answerRound(uid, body.roundId, body.index, body.choice);
    else if (body.action === "finish") result = await finishRound(uid, body.roundId, body.profile);
    else throw new GameError(400, "Invalid action.");
    return Response.json(result, { headers });
  } catch (e) {
    if (e instanceof GameError) return Response.json({ error: e.message }, { status: e.status, headers });
    // Do not send credential, database or stack details to clients.
    return Response.json({ error: "Game service unavailable. Please try again." }, { status: 503, headers });
  }
}
