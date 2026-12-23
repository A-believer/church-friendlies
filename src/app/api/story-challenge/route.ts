import { verifiedPlayer } from "@/lib/player-auth";
import { startStoryRound, updateStoryRound, StoryRoundError } from "@/lib/story-challenge-server";

const headers = { "Cache-Control": "private, no-store" };
const reply = (data: object, status = 200) => Response.json(data, { status, headers });
export async function POST(request: Request) {
  try {
    if (request.headers.get("sec-fetch-site") === "cross-site") return reply({ error: "Invalid request." }, 403);
    if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "JSON required." }, 400);
    const reader = request.body?.getReader();
    if (!reader) return reply({ error: "Body required." }, 400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) { await reader.cancel(); return reply({ error: "Request too large." }, 413); }
      chunks.push(value);
    }
    let body: Record<string, unknown>;
    try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return reply({ error: "Invalid JSON." }, 400); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return reply({ error: "Invalid request." }, 400);
    const uid = await verifiedPlayer(request);
    if (!uid || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return reply({ error: "Sign in required." }, 401);
    if (body.action === "start") return reply(await startStoryRound(uid, body.bookId, body.index, body.level));
    if (body.action === "answer" || body.action === "next")
      return reply(await updateStoryRound(uid, body.id, body.index, body.choice, body.action === "next"));
    return reply({ error: "Invalid action." }, 400);
  } catch (e) {
    if (e instanceof StoryRoundError) return reply({ error: e.message }, e.status);
    return reply({ error: "Story challenges are temporarily unavailable. Please try again." }, 503);
  }
}
