import { firestore } from "@/lib/admin-firestore";
import { getPlayerIdentity } from "@/lib/game-security";
import { verifiedPlayer } from "@/lib/player-auth";
import { mergeStoryProgress } from "@/lib/story-merge";
import { emptyStoryProgress, readStoryProgress } from "@/lib/story-progress";

type Document = { updateTime: string; fields: Record<string, { stringValue?: string }> };
const headers = { "Cache-Control": "private, no-store" };
async function read(path: string): Promise<Document | null> {
  try { return await firestore(`/${path}`, {}, false, false) as Document; }
  catch (error) {
    if (error instanceof Error && error.message.includes("HTTP 404")) return null;
    throw error;
  }
}
function reply(data: object, status = 200) { return Response.json(data, { status, headers }); }
async function handle(request: Request, write: boolean) {
  try {
    const uid = await verifiedPlayer(request);
    if (!uid || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return reply({ error: "Sign in required." }, 401);
    let incoming = emptyStoryProgress();
    let displayName = "";
    if (write) {
      const raw = await request.text();
      if (raw.length > 50000) return reply({ error: "Progress is too large." }, 413);
      let body: { progress?: unknown; displayName?: unknown };
      try { body = JSON.parse(raw); } catch { return reply({ error: "Invalid request." }, 400); }
      if (!body || typeof body !== "object" || !body.progress) return reply({ error: "Progress required." }, 400);
      incoming = readStoryProgress(JSON.stringify(body.progress));
      if (typeof body.displayName === "string") displayName = body.displayName.trim().slice(0, 40);
    }
    const identity = await getPlayerIdentity(uid);
    const path = `storyProgress/${uid}`;
    for (let attempt = 0; attempt < 4; attempt++) {
      const doc = await read(path);
      const stored = readStoryProgress(doc?.fields.state?.stringValue ?? null);
      if (!write) return reply({ progress: stored, profileId: identity.gamerId, displayName: doc?.fields.displayName?.stringValue ?? "" });
      const merged = mergeStoryProgress(stored, incoming);
      const fields = {
        state: { stringValue: JSON.stringify(merged) }, uid: { stringValue: uid },
        profileId: { stringValue: identity.gamerId },
        displayName: { stringValue: displayName || doc?.fields.displayName?.stringValue || "" },
        updatedAt: { timestampValue: new Date().toISOString() },
      };
      const name = `projects/${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;
      try {
        await firestore(":commit", { method: "POST", body: JSON.stringify({ writes: [{
          update: { name, fields }, currentDocument: doc ? { updateTime: doc.updateTime } : { exists: false },
        }] }) });
        return reply({ progress: merged, profileId: identity.gamerId, displayName: fields.displayName.stringValue });
      } catch (error) {
        if (!(error instanceof Error) || !/Activity changed|HTTP 409|HTTP 412/.test(error.message) || attempt === 3) throw error;
      }
    }
    return reply({ error: "Please retry saving." }, 503);
  } catch {
    return reply({ error: "Online story progress is temporarily unavailable." }, 503);
  }
}
export function GET(request: Request) { return handle(request, false); }
export function POST(request: Request) { return handle(request, true); }
