import { accessToken, firestore } from "./admin-firestore";
import { reminderSlot, tokenId, type ReminderLanguage, type ReminderPreferences } from "./push-reminders";
import esReminders from "@/locales/es/reminders.json";
import frReminders from "@/locales/fr/reminders.json";

type Field = { stringValue?: string; booleanValue?: boolean };
type PushDoc = { name: string; updateTime: string; fields: Record<string, Field> };
const collection = "/pushSubscriptions";
const str = (value: string): Field => ({ stringValue: value });
const bool = (value: boolean): Field => ({ booleanValue: value });
const pathFor = (token: string) => `${collection}/${tokenId(token)}`;
const headers = { "Cache-Control": "no-store" };
export { headers as pushHeaders };

export async function saveSubscription(uid: string, token: string, timeZone: string, prefs: ReminderPreferences, language: ReminderLanguage) {
  const fields = { uid: str(uid), token: str(token), timeZone: str(timeZone),
    daily: bool(prefs.daily), weekly: bool(prefs.weekly), encouragement: bool(prefs.encouragement), language: str(language) };
  const mask = new URLSearchParams();
  for (const key of Object.keys(fields)) mask.append("updateMask.fieldPaths", key);
  await firestore(`${pathFor(token)}?${mask}`, { method: "PATCH", body: JSON.stringify({ fields }) });
}

export async function removeSubscription(uid: string, token: string) {
  const path = pathFor(token);
  let doc: PushDoc;
  try { doc = await firestore(path) as PushDoc; }
  catch (error) { if (error instanceof Error && error.message.includes("HTTP 404")) return; throw error; }
  if (doc.fields.uid?.stringValue !== uid) throw new Error("Subscription does not belong to this player.");
  await firestore(`${path}?currentDocument.updateTime=${encodeURIComponent(doc.updateTime)}`, { method: "DELETE" });
}

async function sendMessage(token: string, slot: NonNullable<ReturnType<typeof reminderSlot>>) {
  const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!project) throw new Error("Firebase project is not configured.");
  const bearer = await accessToken();
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(project)}/messages:send`, {
    method: "POST", headers: { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
    body: JSON.stringify({ message: { token, data: { title: slot.title, body: slot.body, url: slot.url },
      webpush: { headers: { TTL: "7200", Urgency: "normal" } } } }),
    signal: AbortSignal.timeout(15000), cache: "no-store",
  });
  if (res.ok) return "sent";
  const data = await res.json().catch(() => null) as { error?: { details?: { errorCode?: string }[] } } | null;
  return data?.error?.details?.some(d => d.errorCode === "UNREGISTERED") ? "expired" : "failed";
}

async function processSubscription(doc: PushDoc, now: Date) {
  const f = doc.fields;
  const token = f.token?.stringValue;
  const zone = f.timeZone?.stringValue;
  if (!token || !zone) return "skipped";
  let slot: ReturnType<typeof reminderSlot>;
  try {
    const language = (f.language?.stringValue === "es" || f.language?.stringValue === "fr" ? f.language.stringValue : "en") as ReminderLanguage;
    slot = reminderSlot(now, zone, { daily: !!f.daily?.booleanValue, weekly: !!f.weekly?.booleanValue,
      encouragement: !!f.encouragement?.booleanValue });
    if (slot && language !== "en") {
      const localized = language === "es" ? esReminders : frReminders;
      slot.title = localized[slot.kind].title;
      slot.body = localized[slot.kind].body;
    }
  } catch { return "skipped"; }
  if (!slot || f.lastSlot?.stringValue === slot.key) return "skipped";
  const path = `${collection}/${doc.name.split("/").at(-1)}`;
  // Claim before sending. Concurrent cron invocations cannot both claim this version.
  let claim: PushDoc;
  try {
    claim = await firestore(`${path}?updateMask.fieldPaths=lastSlot&currentDocument.updateTime=${encodeURIComponent(doc.updateTime)}`, {
      method: "PATCH", body: JSON.stringify({ fields: { lastSlot: str(slot.key) } }),
    }) as PushDoc;
  } catch (error) {
    if (error instanceof Error && error.message.includes("Activity changed")) return "skipped";
    throw error;
  }
  let result: "sent" | "expired" | "failed";
  try { result = await sendMessage(token, slot); } catch { result = "failed"; }
  if (result === "expired") {
    await firestore(`${path}?currentDocument.updateTime=${encodeURIComponent(claim.updateTime)}`, { method: "DELETE" }).catch(() => {});
  } else if (result === "failed") {
    // Release only our claim so the next hourly run can retry within the window.
    await firestore(`${path}?updateMask.fieldPaths=lastSlot&currentDocument.updateTime=${encodeURIComponent(claim.updateTime)}`, {
      method: "PATCH", body: JSON.stringify({ fields: { lastSlot: str("") } }),
    }).catch(() => {});
  }
  return result;
}

export async function deliverReminders(now = new Date()) {
  const totals = { sent: 0, expired: 0, failed: 0, skipped: 0 };
  let page = "";
  do {
    const params = new URLSearchParams({ pageSize: "100" });
    if (page) params.set("pageToken", page);
    const data = await firestore(`${collection}?${params}`, {}, true, false) as { documents?: PushDoc[]; nextPageToken?: string };
    const docs = data.documents ?? [];
    for (let i = 0; i < docs.length; i += 8) {
      const results = await Promise.all(docs.slice(i, i + 8).map(doc => processSubscription(doc, now).catch(() => "failed" as const)));
      for (const result of results) totals[result]++;
    }
    page = data.nextPageToken ?? "";
  } while (page);
  return totals;
}
