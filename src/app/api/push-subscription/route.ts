import { verifiedPlayer } from "@/lib/player-auth";
import { validPreferences, validPushToken, validTimeZone } from "@/lib/push-reminders";
import { pushHeaders as headers, removeSubscription, saveSubscription } from "@/lib/push-store";

export async function POST(request: Request) {
  try {
    if (request.headers.get("sec-fetch-site") === "cross-site" ||
      !request.headers.get("content-type")?.startsWith("application/json")) {
      return Response.json({ error: "Invalid request." }, { status: 400, headers });
    }
    const uid = await verifiedPlayer(request);
    if (!uid) return Response.json({ error: "Sign in required." }, { status: 401, headers });
    const raw = await request.text();
    if (raw.length > 6000) return Response.json({ error: "Request too large." }, { status: 413, headers });
    let body: { action?: string; token?: unknown; timeZone?: unknown; preferences?: unknown; language?: unknown };
    try { body = JSON.parse(raw); } catch { return Response.json({ error: "Invalid request." }, { status: 400, headers }); }
    if (!body || !validPushToken(body.token)) return Response.json({ error: "Invalid subscription." }, { status: 400, headers });
    if (body.action === "disable") await removeSubscription(uid, body.token);
    else if (body.action === "save" && validTimeZone(body.timeZone) && validPreferences(body.preferences)) {
      await saveSubscription(uid, body.token, body.timeZone, body.preferences,
        body.language === "es" || body.language === "fr" ? body.language : "en");
    } else return Response.json({ error: "Invalid settings." }, { status: 400, headers });
    return Response.json({ ok: true }, { headers });
  } catch {
    return Response.json({ error: "Could not update reminders. Please try again." }, { status: 503, headers });
  }
}
