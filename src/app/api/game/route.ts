import { verifiedPlayer } from "@/lib/player-auth";
import { GameError, startRound, answerRound, finishRound, resumeRound, learningProgress, battleConsent, battleRematch, friendlyHistory, friendlyReview,
  questionReviewState, answerReviewQuestion } from "@/lib/game-security";

const headers = { "Cache-Control": "no-store" };


async function authenticated(request: Request) {
  const uid = await verifiedPlayer(request);
  if (!uid) throw new GameError(401, "Sign in required.");
  return uid;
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
    if (body.action === "learning-progress") result = await learningProgress(uid);
    else if (body.action === "question-review-state") result = await questionReviewState(uid);
    else if (body.action === "question-review-answer") result = await answerReviewQuestion(uid, body.questionId, body.correct);
    else if (body.action === "friendly-history") result = await friendlyHistory(uid);
    else if (body.action === "friendly-review") result = await friendlyReview(uid, body.matchId);
    else if (body.action === "battle-consent") result = await battleConsent(uid, body.matchId, body.decision);
    else if (body.action === "battle-rematch") result = await battleRematch(uid, body.matchId, body.decision);
    else if (body.action === "start") result = await startRound(uid, body.level, body.matchId, body.profile, body.daily === true, body.language);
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
