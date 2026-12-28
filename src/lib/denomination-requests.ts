import { randomBytes } from "node:crypto";
import { firestore } from "./admin-firestore";

type FireValue = { stringValue?: string; booleanValue?: boolean; timestampValue?: string };
type FireDoc = { name: string; fields: Record<string, FireValue>; updateTime?: string };
export type DenominationRequest = { id: string; uid: string; displayName: string; fromName: string; toKey: string; toName: string; country: string; createdAt: string; status: "pending" | "approved" | "rejected" };
export type PlayerDenomination = { denomKey: string; denomName: string; denomAbbr: string; country: string; displayName?: string };
const str = (stringValue: string) => ({ stringValue });
const stamp = (timestampValue: string) => ({ timestampValue });
const requestPath = (id: string) => `denominationChangeRequests/${id}`;
export async function currentPlayerDenomination(uid: string): Promise<PlayerDenomination | null> {
  const doc = await firestore(`/players/${uid}`, {}, false, false).catch(() => null) as FireDoc | null;
  if (!doc?.fields.denomKey?.stringValue || !doc.fields.denomName?.stringValue || !doc.fields.denomAbbr?.stringValue) return null;
  return { denomKey: doc.fields.denomKey.stringValue, denomName: doc.fields.denomName.stringValue, denomAbbr: doc.fields.denomAbbr.stringValue,
    country: doc.fields.country?.stringValue ?? "Unknown", ...(doc.fields.displayName?.stringValue ? { displayName: doc.fields.displayName.stringValue } : {}) };
}
const parse = (doc: FireDoc): DenominationRequest => {
  const f = doc.fields;
  return { id: doc.name.split("/").at(-1)!, uid: f.uid?.stringValue ?? "", displayName: f.displayName?.stringValue ?? "Player",
    fromName: f.fromName?.stringValue ?? "Unknown church", toKey: f.toKey?.stringValue ?? "", toName: f.toName?.stringValue ?? "",
    country: f.country?.stringValue ?? "Unknown", createdAt: f.createdAt?.timestampValue ?? "", status: (f.status?.stringValue ?? "pending") as DenominationRequest["status"] };
};

async function hasPlayed(uid: string) {
  const query = { structuredQuery: { from: [{ collectionId: "activities" }], where: { fieldFilter: {
    field: { fieldPath: "uid" }, op: "EQUAL", value: str(uid),
  } }, limit: 1 } };
  const rows = await firestore(":runQuery", { method: "POST", body: JSON.stringify(query) }, false, false) as { document?: FireDoc }[];
  return rows.some(row => Boolean(row.document));
}

export async function requestDenominationChange(uid: string, profile: { toKey: string; toName: string; toAbbr: string; country: string; displayName: string }) {
  if (!/^[A-Za-z0-9_-]{1,60}$/.test(profile.toKey) || profile.toName.length < 2 || profile.toName.length > 60 || profile.toAbbr.length > 60) throw new Error("Invalid denomination.");
  const playerPath = `players/${uid}`;
  const current = await firestore(`/${playerPath}`, {}, false, false).catch(() => null) as FireDoc | null;
  const fromName = current?.fields.denomName?.stringValue ?? "Unknown church";
  if (current?.fields.denomKey?.stringValue === profile.toKey) return { status: "unchanged" as const };
  if (!await hasPlayed(uid)) {
    const params = new URLSearchParams();
    for (const field of ["denomKey", "denomName", "denomAbbr", "country", "displayName", "updatedAt"]) params.append("updateMask.fieldPaths", field);
    await firestore(`/${playerPath}?${params}`, { method: "PATCH", body: JSON.stringify({ fields: {
      denomKey: str(profile.toKey), denomName: str(profile.toName), denomAbbr: str(profile.toAbbr), country: str(profile.country),
      displayName: str(profile.displayName), updatedAt: stamp(new Date().toISOString()),
    } }) });
    return { status: "approved" as const };
  }
  const id = randomBytes(12).toString("hex");
  const request: DenominationRequest = { id, uid, displayName: profile.displayName, fromName, toKey: profile.toKey, toName: profile.toName,
    country: profile.country, createdAt: new Date().toISOString(), status: "pending" };
  await firestore(`/${requestPath(id)}?currentDocument.exists=false`, { method: "PATCH", body: JSON.stringify({ fields: {
    uid: str(uid), displayName: str(request.displayName), fromName: str(fromName), toKey: str(profile.toKey), toName: str(profile.toName),
    toAbbr: str(profile.toAbbr), country: str(profile.country), createdAt: stamp(request.createdAt), status: str("pending"),
  } }) });
  return { status: "pending" as const };
}

export async function listDenominationRequests() {
  const result: DenominationRequest[] = [];
  let token = "";
  do {
    const params = new URLSearchParams({ pageSize: "100", orderBy: "createdAt desc" });
    if (token) params.set("pageToken", token);
    const page = await firestore(`/denominationChangeRequests?${params}`, {}, false, false) as { documents?: FireDoc[]; nextPageToken?: string };
    result.push(...(page.documents ?? []).map(parse)); token = page.nextPageToken ?? "";
  } while (token);
  return result;
}

export async function decideDenominationRequest(id: string, decision: "approved" | "rejected") {
  if (!/^[a-f0-9]{24}$/.test(id)) throw new Error("Invalid request.");
  const path = requestPath(id);
  const doc = await firestore(`/${path}`, {}, false, false) as FireDoc;
  if (doc.fields.status?.stringValue !== "pending") throw new Error("This request has already been reviewed.");
  if (decision === "approved") {
    const uid = doc.fields.uid?.stringValue ?? "";
    const profilePath = `players/${uid}`;
    const player = await firestore(`/${profilePath}`, {}, false, false).catch(() => null) as FireDoc | null;
    if (!player) throw new Error("Player profile not found.");
    const params = new URLSearchParams();
    for (const field of ["denomKey", "denomName", "denomAbbr", "country", "updatedAt"]) params.append("updateMask.fieldPaths", field);
    await firestore(`/${profilePath}?${params}`, { method: "PATCH", body: JSON.stringify({ fields: {
      denomKey: str(doc.fields.toKey?.stringValue ?? ""), denomName: str(doc.fields.toName?.stringValue ?? ""),
      denomAbbr: str(doc.fields.toAbbr?.stringValue ?? doc.fields.toName?.stringValue ?? ""),
      country: str(doc.fields.country?.stringValue ?? "Unknown"), updatedAt: stamp(new Date().toISOString()),
    } }) });
  }
  await firestore(`/${path}?updateMask.fieldPaths=status`, { method: "PATCH", body: JSON.stringify({ fields: { status: str(decision) } }) });
}
