import { createHash, createSign } from "node:crypto";
import { reportDays, summarizeGames, type GameStatRow } from "./game-stats";
import { ADMIN_PAGE_SIZE } from "./admin-pagination";
import { firestoreTransport } from "./firestore-transport";
import { xpProgress } from "./player-xp";
import { LEVEL_INFO, type Difficulty } from "./questions";
import { normalizeCountry } from "./locations";

type Value = { stringValue?: string; integerValue?: string; booleanValue?: boolean; timestampValue?: string; arrayValue?: { values?: Value[] } };
type FireDocument = { name: string; fields: Record<string, Value>; updateTime: string };
export type Activity = {
  id: string; uid: string; denomKey: string; denomName: string; denomAbbr: string;
  country: string; mode: "solo" | "battle"; points: number; won: boolean; voided: boolean; createdAt: string; scoringVersion: number; level?: string;
  mixedDaily?: boolean; correctCount?: number;
};

let cached: { token: string; expires: number } | undefined;
let tokenPending: Promise<string> | undefined;
function config() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("Firestore admin credentials are not configured.");
  let account: { project_id: string; client_email: string; private_key: string };
  try {
    account = JSON.parse(raw);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON. Set it to the complete service-account key JSON.");
  }
  if (!account.project_id || !account.client_email || !account.private_key) throw new Error("Invalid admin credentials.");
  if (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID && account.project_id !== process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
    throw new Error("The service account and web app use different Firebase projects.");
  }
  return account;
}
async function refreshAccessToken() {
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const account = config();
  const now = Math.floor(Date.now() / 1000);
  const encode = (v: object) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: account.client_email, scope: "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  })}`;
  let signature: string;
  try {
    signature = createSign("RSA-SHA256").update(unsigned).sign(account.private_key.replace(/\\n/g, "\n"), "base64url");
  } catch {
    throw new Error("The service-account private key is invalid.");
  }
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Google rejected the service account. Check that the key is active and belongs to this project.");
  const data = await res.json() as { access_token: string; expires_in: number };
  cached = { token: data.access_token, expires: Date.now() + data.expires_in * 1000 };
  return cached.token;
}
export async function accessToken() {
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  if (!tokenPending) tokenPending = refreshAccessToken();
  try { return await tokenPending; } finally { tokenPending = undefined; }
}
function root() {
  return `projects/${config().project_id}/databases/(default)/documents`;
}
export async function firestore(path: string, init: RequestInit = {}, invalidateOnWrite = true, cacheReads = true) {
  const token = await accessToken();
  const res = await firestoreTransport.request(`https://firestore.googleapis.com/v1/${root()}${path}`, {
    ...init, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, cache: "no-store",
  }, invalidateOnWrite, cacheReads);
  if (!res.ok) {
    if (res.status === 409 || res.status === 412) throw new Error("Activity changed. Refresh and try again.");
    if (res.status === 403) throw new Error("The service account lacks Firestore access. Grant Cloud Datastore User in Google Cloud IAM.");
    if (res.status === 404) throw new Error("Firestore returned HTTP 404.");
    if (res.status === 429) {
      console.warn("Firestore throttled a request (HTTP 429). Check Firestore usage and Google Cloud quotas.");
      throw new Error("Firestore is rate-limited or out of quota. Check Firestore usage and Google Cloud quotas, then retry.");
    }
    throw new Error(`Firestore returned HTTP ${res.status}. Check the server logs and project configuration.`);
  }
  return res.data;
}
function decode(doc: FireDocument): Activity {
  const f = doc.fields ?? {};
  const str = (key: string) => f[key]?.stringValue ?? "";
  return {
    id: doc.name.split("/").at(-1)!, uid: str("uid"), denomKey: str("denomKey"),
    denomName: str("denomName"), denomAbbr: str("denomAbbr"), country: str("country"),
    mode: str("mode") as Activity["mode"], points: Number(f.points?.integerValue ?? 0),
    level: str("level") || undefined,
    mixedDaily: f.mixedDaily?.booleanValue ?? false,
    correctCount: f.correctCount?.integerValue !== undefined ? Number(f.correctCount.integerValue) : undefined,
    scoringVersion: Number(f.scoringVersion?.integerValue ?? 1),
    won: f.won?.booleanValue ?? false, voided: f.voided?.booleanValue ?? false,
    createdAt: f.createdAt?.timestampValue ?? "",
  };
}
// Cursor offsets preserve matches left over in a Firestore page after filtering.
async function filteredDocuments(path: string, orderBy: string, pageToken: string, matches: (doc: FireDocument) => boolean, filtering = false) {
  let cursor = { token: "", offset: 0 };
  if (pageToken) {
    try {
      const parsed = JSON.parse(Buffer.from(pageToken, "base64url").toString()) as typeof cursor;
      if (typeof parsed.token !== "string" || !Number.isInteger(parsed.offset) || parsed.offset < 0 || parsed.offset > 100) throw new Error();
      cursor = parsed;
    } catch { throw new Error("Invalid page token. Refresh the table."); }
  }
  const rows: FireDocument[] = [];
  const encode = (value: typeof cursor) => Buffer.from(JSON.stringify(value)).toString("base64url");
  for (let scan = 0; ; scan++) {
    const params = new URLSearchParams({ pageSize: filtering ? "100" : String(ADMIN_PAGE_SIZE), orderBy });
    if (cursor.token) params.set("pageToken", cursor.token);
    const data = await firestore(`${path}?${params}`) as { documents?: FireDocument[]; nextPageToken?: string };
    const docs = data.documents ?? [];
    for (let i = cursor.offset; i < docs.length; i++) {
      if (!matches(docs[i])) continue;
      if (filtering && rows.length === ADMIN_PAGE_SIZE) {
        return { rows, nextPageToken: encode({ token: cursor.token, offset: i }) };
      }
      rows.push(docs[i]);
      if (!filtering && rows.length === ADMIN_PAGE_SIZE) {
        const next = i + 1 < docs.length ? { token: cursor.token, offset: i + 1 }
          : data.nextPageToken ? { token: data.nextPageToken, offset: 0 } : null;
        return { rows, nextPageToken: next ? encode(next) : "" };
      }
    }
    if (!data.nextPageToken) return { rows, nextPageToken: "" };
    cursor = { token: data.nextPageToken, offset: 0 };
    // Bound searches over large collections. The next page continues the scan.
    if (scan >= 1) return { rows, nextPageToken: encode(cursor) };
  }
}

const includesSearch = (values: (string | undefined)[], search: string) =>
  !search || values.some(value => value?.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));

export const ACTIVITY_SORTS = ["createdAt", "denomName", "country", "points", "mode"] as const;
export type ActivitySort = typeof ACTIVITY_SORTS[number];
export async function listActivities(pageToken = "", sort: ActivitySort = "createdAt", direction: "asc" | "desc" = "desc",
  filter = "", country = "", status = "", level = "", search = "") {
  const page = await filteredDocuments("/activities", `${sort} ${direction}`, pageToken, doc => {
    const row = decode(doc);
    return (!filter || row.mode === filter) && (!country || normalizeCountry(row.country) === normalizeCountry(country))
      && (!status || row.voided === (status === "voided")) && (!level || (row.level ?? "legacy") === level)
      && includesSearch([row.id, row.uid, row.denomName, row.country], search);
  }, Boolean(filter || country || status || level || search));
  return { activities: page.rows.map(decode), nextPageToken: page.nextPageToken };
}

export type BoardEntry = { key: string; name: string; points: number; rank: number };
export async function adminLeaderboard(country = "") {
  const scores = new Map<string, { name: string; points: number }>();
  if (!country) {
    let token = "";
    do {
      const params = new URLSearchParams({ pageSize: "300", orderBy: "rankingPoints desc" });
      if (token) params.set("pageToken", token);
      const data = await firestore(`/denominations?${params}`) as { documents?: FireDocument[]; nextPageToken?: string };
      for (const doc of data.documents ?? []) {
        if (doc.fields.rankingPoints?.integerValue === undefined) continue;
        const key = doc.name.split("/").at(-1)!;
        scores.set(key, { name: doc.fields.name?.stringValue ?? key, points: Number(doc.fields.rankingPoints.integerValue) });
      }
      token = data.nextPageToken ?? "";
    } while (token);
  } else {
    let last = "";
    do {
      const query = {
        from: [{ collectionId: "activities" }],
        orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
        limit: 300,
        ...(last ? { startAt: { values: [{ referenceValue: last }], before: false } } : {}),
      };
      const data = await firestore(":runQuery", { method: "POST", body: JSON.stringify({ structuredQuery: query }) }) as { document?: FireDocument }[];
      const docs = data.flatMap((item) => item.document ? [item.document] : []);
      for (const doc of docs) {
        const f = doc.fields;
        if (normalizeCountry(f.country?.stringValue ?? "") !== normalizeCountry(country)) continue;
        if (f.voided?.booleanValue || !["2", "3", "4", "5", "6"].includes(f.scoringVersion?.integerValue ?? "")) continue;
        const key = f.denomKey?.stringValue;
        if (!key) continue;
        const entry = scores.get(key) ?? { name: f.denomName?.stringValue ?? key, points: 0 };
        const version = Number(f.scoringVersion?.integerValue);
        const weight = version === 3 ? (({ easy: 1, medium: 2, hard: 3, expert: 4 } as Record<string, number>)[f.level?.stringValue ?? "easy"] ?? 1) : 1;
        entry.points += Number(f.points?.integerValue ?? 0) * weight + Number(f.rankingAdjustment?.integerValue ?? 0);
        scores.set(key, entry);
      }
      last = docs.length === 300 ? docs[docs.length - 1].name : "";
    } while (last);
  }
  let previous = NaN, rank = 0;
  const entries: BoardEntry[] = [...scores].map(([key, value]) => ({ key, ...value, rank: 0 }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name) || a.key.localeCompare(b.key))
    .map((entry, index) => {
      if (entry.points !== previous) rank = index + 1;
      previous = entry.points;
      return { ...entry, rank };
    });
  return { entries, leaders: entries.filter((e) => e.rank === 1), trailing: entries.filter((e) => e.points === entries.at(-1)?.points) };
}

export function validDay(day: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
}

// One random browser ID per visitor, with a separate record per UTC day.
export async function recordVisit(browserId: string, day: string, sessionId?: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(browserId) || !validDay(day)) {
    throw new Error("Invalid visit.");
  }
  const id = createHash("sha256").update(browserId).digest("hex");
  const token = await accessToken();
  const fields = { firstSeen: { timestampValue: new Date().toISOString() }, day: { stringValue: day } };
  for (const path of [`visitors/${id}`, `visitDays/${day}/visitors/${id}`]) {
    const res = await firestoreTransport.request(`https://firestore.googleapis.com/v1/${root()}/${path}?currentDocument.exists=false`, {
      method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ fields }), cache: "no-store",
    }, false);
    if (!res.ok && res.status !== 409 && res.status !== 412) throw new Error(`Visit recording failed (HTTP ${res.status}).`);
  }
  if (sessionId) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId)) throw new Error("Invalid session.");
    const session = createHash("sha256").update(`${id}:${sessionId}`).digest("hex");
    const res = await firestoreTransport.request(`https://firestore.googleapis.com/v1/${root()}/visitSessions/${session}?currentDocument.exists=false`, {
      method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ fields }), cache: "no-store",
    }, false);
    if (!res.ok && res.status !== 409 && res.status !== 412) throw new Error("Session recording failed.");
  }
}

// Associate a tracked browser with a verified completed activity. No UID is stored in visitor records.
export async function markVisitorPlayed(browserId: string, activityId: string, uid: string, day: string) {
  if (!/^[a-zA-Z0-9]{20}$/.test(activityId)) throw new Error("Invalid activity.");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(browserId) || !validDay(day)) {
    throw new Error("Invalid visit.");
  }
  const activity = await firestore(`/activities/${activityId}`) as FireDocument;
  if (activity.fields.uid?.stringValue !== uid || activity.fields.voided?.booleanValue) throw new Error("Invalid activity.");
  const id = createHash("sha256").update(browserId).digest("hex");
  const paths = [`visitors/${id}`, `visitDays/${day}/visitors/${id}`];
  const mark = async (path: string) => {
    try {
      await firestore(`/${path}?updateMask.fieldPaths=played&currentDocument.exists=true`, {
        method: "PATCH", body: JSON.stringify({ fields: { played: { booleanValue: true } } }),
      }, false);
      return true;
    } catch (e) {
      if (e instanceof Error && e.message.includes("HTTP 404")) return false;
      throw e;
    }
  };
  // The visit normally exists already. Create missing records only when needed.
  const marked = await Promise.all(paths.map(mark));
  if (marked.some(value => !value)) {
    await recordVisit(browserId, day);
    await Promise.all(paths.filter((_, i) => !marked[i]).map(mark));
  }
}

async function countDocuments(collectionId: string, parent = "", field?: { path: string; value: Value }) {
  const query = {
    from: [{ collectionId }],
    ...(field ? { where: { fieldFilter: { field: { fieldPath: field.path }, op: "EQUAL", value: field.value } } } : {}),
  };
  const data = await firestore(`${parent}:runAggregationQuery`, {
    method: "POST", body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: query, aggregations: [{ alias: "total", count: {} }] } }),
  }) as { result?: { aggregateFields?: { total?: { integerValue?: string } } } }[];
  return Number(data[0]?.result?.aggregateFields?.total?.integerValue ?? 0);
}

// One document per hashed browser ID, created on its first support link click.
export async function recordSupportClick(browserId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(browserId)) {
    throw new Error("Invalid browser ID.");
  }
  const id = createHash("sha256").update(browserId).digest("hex");
  const token = await accessToken();
  const res = await firestoreTransport.request(`https://firestore.googleapis.com/v1/${root()}/supportClickers/${id}?currentDocument.exists=false`, {
    method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { firstClickAt: { timestampValue: new Date().toISOString() } } }),
    cache: "no-store",
  }, false);
  if (!res.ok && res.status !== 409 && res.status !== 412) throw new Error("Support click could not be recorded.");
}

export function supportClickerCount() {
  return countDocuments("supportClickers");
}

export function audienceTotals() {
  return firestoreTransport.memoize("audience", 20_000, buildAudienceTotals);
}
async function buildAudienceTotals() {
  const [total, played, sessions, plays, todayCount] = await Promise.all([
    countVisitors(),
    countDocuments("visitors", "", { path: "played", value: { booleanValue: true } }),
    countDocuments("visitSessions"),
    countDocuments("activities", "", { path: "voided", value: { booleanValue: false } }),
    countVisitors(`/visitDays/${new Date().toISOString().slice(0, 10)}`),
  ]);
  return { total, played, sessions, plays, todayCount };
}

async function countVisitors(parent = "") {
  const data = await firestore(`${parent}:runAggregationQuery`, {
    method: "POST", body: JSON.stringify({ structuredAggregationQuery: {
      structuredQuery: { from: [{ collectionId: "visitors" }] }, aggregations: [{ alias: "total", count: {} }],
    } }),
  }) as { result?: { aggregateFields?: { total?: { integerValue?: string } } } }[];
  return Number(data[0]?.result?.aggregateFields?.total?.integerValue ?? 0);
}

export function visitorReport(day: string, pageToken = "", search = "", playedFilter = "") {
  return firestoreTransport.memoize(JSON.stringify(["visitors", day, pageToken, search, playedFilter]), 15_000,
    () => buildVisitorReport(day, pageToken, search, playedFilter));
}
async function buildVisitorReport(day: string, pageToken: string, search: string, playedFilter: string) {
  if (!validDay(day)) throw new Error("Choose a valid date.");
  const today = new Date().toISOString().slice(0, 10);
  const [total, todayCount, dayCount, data, played, dayPlayed, sessions, daySessions, plays, dayPlayCount] = await Promise.all([
    countVisitors(), countVisitors(`/visitDays/${today}`), countVisitors(`/visitDays/${day}`),
    filteredDocuments(`/visitDays/${day}/visitors`, "firstSeen desc", pageToken, d =>
      includesSearch([d.name.split("/").at(-1)], search) &&
      (!playedFilter || (d.fields.played?.booleanValue === true) === (playedFilter === "played")), Boolean(search || playedFilter)),
    countDocuments("visitors", "", { path: "played", value: { booleanValue: true } }),
    countDocuments("visitors", `/visitDays/${day}`, { path: "played", value: { booleanValue: true } }),
    countDocuments("visitSessions"),
    countDocuments("visitSessions", "", { path: "day", value: { stringValue: day } }),
    countDocuments("activities", "", { path: "voided", value: { booleanValue: false } }),
    countPlaysOnDay(day),
  ]);
  return { total, todayCount, dayCount, played, dayPlayed, sessions, daySessions, plays, dayPlays: dayPlayCount, day, visitors: data.rows.map((d) => ({
    id: d.name.split("/").at(-1)!, firstSeen: d.fields.firstSeen?.timestampValue ?? "", day, played: d.fields.played?.booleanValue === true,
  })), nextPageToken: data.nextPageToken ?? "" };
}

async function countPlaysOnDay(day: string) {
  const end = new Date(Date.parse(day) + 86_400_000).toISOString();
  let count = 0;
  let cursor: { time: string; name: string } | undefined;
  for (;;) {
    const query = {
      from: [{ collectionId: "activities" }], select: { fields: [{ fieldPath: "createdAt" }, { fieldPath: "voided" }] },
      where: { compositeFilter: { op: "AND", filters: [
        { fieldFilter: { field: { fieldPath: "createdAt" }, op: "GREATER_THAN_OR_EQUAL", value: { timestampValue: `${day}T00:00:00Z` } } },
        { fieldFilter: { field: { fieldPath: "createdAt" }, op: "LESS_THAN", value: { timestampValue: end } } },
      ] } },
      orderBy: [{ field: { fieldPath: "createdAt" }, direction: "ASCENDING" }, { field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
      limit: 300,
      ...(cursor ? { startAt: { values: [{ timestampValue: cursor.time }, { referenceValue: cursor.name }], before: false } } : {}),
    };
    const data = await firestore(":runQuery", { method: "POST", body: JSON.stringify({ structuredQuery: query }) }) as { document?: FireDocument }[];
    const docs = data.flatMap(item => item.document ? [item.document] : []);
    count += docs.filter(doc => doc.fields.voided?.booleanValue === false).length;
    if (docs.length < 300) return count;
    const last = docs[docs.length - 1];
    cursor = { time: last.fields.createdAt.timestampValue!, name: last.name };
  }
}

export function gameReport() {
  return firestoreTransport.memoize("game-report", 30_000, buildGameReport);
}
async function buildGameReport() {
  const now = new Date();
  const days = reportDays(now);
  const count = await firestore(":runAggregationQuery", {
    method: "POST", body: JSON.stringify({ structuredAggregationQuery: {
      structuredQuery: {
        from: [{ collectionId: "activities" }],
        where: { fieldFilter: { field: { fieldPath: "voided" }, op: "EQUAL", value: { booleanValue: false } } },
      },
      aggregations: [{ alias: "total", count: {} }],
    } }),
  }) as { result?: { aggregateFields?: { total?: { integerValue?: string } } } }[];
  const allTime = Number(count[0]?.result?.aggregateFields?.total?.integerValue ?? 0);
  const rows: GameStatRow[] = [];
  let cursor: { time: string; name: string } | undefined;
  let partial = false;
  // Bound reads on a busy project. The UI labels any incomplete report.
  for (let page = 0; page < 10; page++) {
    const query = {
      from: [{ collectionId: "activities" }],
      where: { compositeFilter: { op: "AND", filters: [
        { fieldFilter: { field: { fieldPath: "createdAt" }, op: "GREATER_THAN_OR_EQUAL", value: { timestampValue: `${days[0]}T00:00:00Z` } } },
        { fieldFilter: { field: { fieldPath: "createdAt" }, op: "LESS_THAN_OR_EQUAL", value: { timestampValue: now.toISOString() } } },
      ] } },
      orderBy: [
        { field: { fieldPath: "createdAt" }, direction: "DESCENDING" },
        { field: { fieldPath: "__name__" }, direction: "DESCENDING" },
      ],
      limit: 300,
      ...(cursor ? { startAt: { values: [{ timestampValue: cursor.time }, { referenceValue: cursor.name }], before: false } } : {}),
    };
    const result = await firestore(":runQuery", { method: "POST", body: JSON.stringify({ structuredQuery: query }) }) as { document?: FireDocument }[];
    const docs = result.flatMap((item) => item.document ? [item.document] : []);
    rows.push(...docs.map(decode));
    if (docs.length < 300) break;
    const last = docs[docs.length - 1];
    cursor = { time: last.fields.createdAt.timestampValue!, name: last.name };
    if (page === 9) partial = true;
  }
  return summarizeGames(rows, now, allTime, partial);
}
export async function listPlayers(pageToken = "", search = "", country = "") {
  const data = await filteredDocuments("/players", "updatedAt desc", pageToken, d =>
    (!country || normalizeCountry(d.fields.country?.stringValue ?? "") === normalizeCountry(country)) &&
    includesSearch([d.name.split("/").at(-1), d.fields.displayName?.stringValue, d.fields.denomName?.stringValue, d.fields.country?.stringValue], search), Boolean(search || country));
  const players = await Promise.all(data.rows.map(async d => {
    const uid = d.name.split("/").at(-1)!;
    let progress: FireDocument | null = null;
    try { progress = await firestore(`/playerXp/${uid}`) as FireDocument; }
    catch (e) { if (!(e instanceof Error) || !e.message.includes("HTTP 404")) throw e; }
    const xp = Number(progress?.fields.xp?.integerValue ?? 0);
    return { uid, church: d.fields.denomName?.stringValue ?? "", name: d.fields.displayName?.stringValue ?? "",
      country: d.fields.country?.stringValue ?? "", updatedAt: d.fields.updatedAt?.timestampValue ?? "",
      xp, level: xpProgress(xp).level, referrals: Number(progress?.fields.referrals?.integerValue ?? 0) };
  }));
  return {
    players,
    nextPageToken: data.nextPageToken,
  };
}
export function livePlayers() {
  return firestoreTransport.memoize("live-players", 5_000, buildLivePlayers);
}
async function buildLivePlayers() {
  const queue = await firestore("/queue?pageSize=100&orderBy=heartbeat%20desc") as { documents?: FireDocument[] };
  const matches = await firestore("/matches?pageSize=20&orderBy=createdAt%20desc") as { documents?: FireDocument[] };
  const waiting = (queue.documents ?? []).filter((d) =>
    d.fields.status?.stringValue === "waiting" && Date.now() - Date.parse(d.fields.heartbeat?.timestampValue ?? "") < 25_000
  ).map((d) => d.fields.uid?.stringValue ?? "");
  const recent = (matches.documents ?? []).filter((d) =>
    Date.now() - Date.parse(d.fields.createdAt?.timestampValue ?? "") < 180_000
  );
  const battles = await Promise.all(recent.map(async (d) => {
    const id = d.name.split("/").at(-1)!;
    const progress = await firestore(`/matches/${id}/progress?pageSize=2`) as { documents?: FireDocument[] };
    return (d.fields.players?.arrayValue?.values ?? []).map((p) => {
      const uid = p.stringValue ?? "";
      const fields = progress.documents?.find((x) => x.name.endsWith(`/${uid}`))?.fields;
      return { uid, points: Number(fields?.score?.integerValue ?? 0), done: fields?.done?.booleanValue ?? false };
    });
  }));
  return { waiting, battles: battles.filter((players) => players.some((p) => !p.done)) };
}
export async function editActivity(id: string, changes: Pick<Activity, "country" | "points" | "won" | "voided">) {
  if (!/^[a-zA-Z0-9]{20}$/.test(id)) throw new Error("Invalid activity ID.");
  const doc = await firestore(`/activities/${id}`) as FireDocument;
  const old = decode(doc);
  if (changes.points > (old.mixedDaily ? 15 : old.scoringVersion >= 5 ? 5 * (old.scoringVersion >= 6 ? (LEVEL_INFO[old.level as Difficulty]?.weight ?? 1) : (({ easy: 1, medium: 2, hard: 3, expert: 4 } as Record<string, number>)[old.level ?? "easy"] ?? 1)) : old.scoringVersion === 4 ? 25 : old.scoringVersion === 3 || old.scoringVersion === 2 ? 5 : old.mode === "solo" ? 950 : 1050) || (old.mode === "solo" && changes.won)) {
    throw new Error("Invalid score or win for this mode.");
  }
  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(old.denomKey)) throw new Error("Invalid denomination.");
  const active = !changes.voided;
  const adjustment = Number(doc.fields.rankingAdjustment?.integerValue ?? 0);
  const delta = (active ? changes.points : 0) - (!old.voided ? old.points : 0);
  const adjustedDelta = delta + (Number(active) - Number(!old.voided)) * adjustment;
  const rankingDelta = adjustedDelta * (old.scoringVersion === 3 ? (({ easy: 1, medium: 2, hard: 3, expert: 4 } as Record<string, number>)[old.level ?? "easy"] ?? 1) : 1);
  const gamesDelta = Number(active) - Number(!old.voided);
  const winsDelta = Number(active && changes.won) - Number(!old.voided && old.won);
  const integer = (n: number) => ({ integerValue: String(n) });
  const fields = {
    country: { stringValue: changes.country }, points: integer(changes.points),
    won: { booleanValue: changes.won }, voided: { booleanValue: changes.voided },
    ...(old.mixedDaily && changes.points !== old.points ? { correctCount: integer(-1) } : {}),
  };
  await firestore(":commit", { method: "POST", body: JSON.stringify({ writes: [
    { update: { name: doc.name, fields }, updateMask: { fieldPaths: Object.keys(fields) }, currentDocument: { updateTime: doc.updateTime } },
    { transform: { document: `${root()}/denominations/${old.denomKey}`, fieldTransforms: [
      { fieldPath: "totalPoints", increment: integer(adjustedDelta) },
      ...(old.scoringVersion >= 2 ? [{ fieldPath: "rankingPoints", increment: integer(rankingDelta) }] : []),
      { fieldPath: "gamesPlayed", increment: integer(gamesDelta) },
      { fieldPath: "wins", increment: integer(winsDelta) },
      { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
    ] }, currentDocument: { exists: true } },
  ] }) });
  return { ...old, ...changes };
}

export type StandingKey = "all" | "solo" | "battle" | "easy" | "medium" | "apologist" | "hard" | "expert";
export type Standings = Record<StandingKey, BoardEntry[]>;
const standingKeys: StandingKey[] = ["all", "solo", "battle", "easy", "medium", "apologist", "hard", "expert"];

export function isStandingKey(value: string): value is StandingKey {
  return standingKeys.includes(value as StandingKey);
}

// The table needs the complete selected board, while graphics only need the top entries.
export function adminBoard(board: StandingKey, country = ""): Promise<BoardEntry[]> {
  if (board !== "all") return graphicLeaderboard(board, country);
  return firestoreTransport.memoize(JSON.stringify(["admin-board", country]), 30_000,
    async () => (await adminLeaderboard(country)).entries);
}

// Load the full selected board so the publishing preview can choose any 10-place range.
export function graphicLeaderboard(board: StandingKey, country = "") {
  return firestoreTransport.memoize(JSON.stringify(["graphic-board", board, country]), 30_000, () => buildGraphicLeaderboard(board, country));
}
async function buildGraphicLeaderboard(board: StandingKey, country: string) {
  if (board === "all" && !country) {
    const documents: FireDocument[] = [];
    let token = "";
    do {
      const params = new URLSearchParams({ pageSize: "300", orderBy: "rankingPoints desc" });
      if (token) params.set("pageToken", token);
      const page = await firestore(`/denominations?${params}`) as { documents?: FireDocument[]; nextPageToken?: string };
      documents.push(...(page.documents ?? []));
      token = page.nextPageToken ?? "";
    } while (token);
    let previous = NaN, rank = 0;
    return documents.map(doc => ({
      key: doc.name.split("/").at(-1)!, name: doc.fields.name?.stringValue ?? doc.name.split("/").at(-1)!,
      points: Number(doc.fields.rankingPoints?.integerValue ?? 0), rank: 0,
    })).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name) || a.key.localeCompare(b.key))
      .map((entry, index) => { if (entry.points !== previous) rank = index + 1; previous = entry.points; return { ...entry, rank }; });
  }
  if (board === "all") return (await adminLeaderboard(country)).entries;
  const field = board === "solo" || board === "battle" ? "mode" : "level";
  const scores = new Map<string, { name: string; points: number }>();
  let cursor = "";
  do {
    const query = {
      from: [{ collectionId: "activities" }],
      where: { fieldFilter: { field: { fieldPath: field }, op: "EQUAL", value: { stringValue: board } } },
      orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }], limit: 300,
      ...(cursor ? { startAt: { values: [{ referenceValue: cursor }], before: false } } : {}),
    };
    const data = await firestore(":runQuery", { method: "POST", body: JSON.stringify({ structuredQuery: query }) }) as { document?: FireDocument }[];
    const docs = data.flatMap(item => item.document ? [item.document] : []);
    for (const doc of docs) {
      const f = doc.fields;
      const version = Number(f.scoringVersion?.integerValue ?? 1);
      if (f.voided?.booleanValue || ![2, 3, 4, 5, 6].includes(version) || (country && normalizeCountry(f.country?.stringValue ?? "") !== normalizeCountry(country))) continue;
      const key = f.denomKey?.stringValue;
      if (!key) continue;
      const weight = version === 3 ? (({ easy: 1, medium: 2, hard: 3, expert: 4 } as Record<string, number>)[f.level?.stringValue ?? "easy"] ?? 1) : 1;
      const entry = scores.get(key) ?? { name: f.denomName?.stringValue ?? key, points: 0 };
      entry.points += Number(f.points?.integerValue ?? 0) * weight + Number(f.rankingAdjustment?.integerValue ?? 0);
      scores.set(key, entry);
    }
    cursor = docs.length === 300 ? docs[docs.length - 1].name : "";
  } while (cursor);
  let previous = NaN, rank = 0;
  return [...scores].map(([key, value]) => ({ key, ...value, rank: 0 }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
    .map((entry, index) => { if (entry.points !== previous) rank = index + 1; previous = entry.points; return { ...entry, rank }; });
}

export function adminStandings(country = ""): Promise<Standings> {
  return firestoreTransport.memoize(JSON.stringify(["standings", country]), 30_000, () => buildAdminStandings(country));
}
async function buildAdminStandings(country: string): Promise<Standings> {
  const all = await adminLeaderboard(country);
  const maps = Object.fromEntries(standingKeys.slice(1).map(k => [k, new Map<string, { name: string; points: number }>()])) as Record<Exclude<StandingKey, "all">, Map<string, { name: string; points: number }>>;
  let token = "";
  do {
    const params = new URLSearchParams({ pageSize: "300" });
    if (token) params.set("pageToken", token);
    const page = await firestore(`/activities?${params}`) as { documents?: FireDocument[]; nextPageToken?: string };
    for (const doc of page.documents ?? []) {
      const f = doc.fields;
      const version = Number(f.scoringVersion?.integerValue ?? 1);
      if (f.voided?.booleanValue || ![2, 3, 4, 5, 6].includes(version) || (country && normalizeCountry(f.country?.stringValue ?? "") !== normalizeCountry(country))) continue;
      const key = f.denomKey?.stringValue;
      const mode = f.mode?.stringValue;
      const level = f.level?.stringValue;
      if (!key || (mode !== "solo" && mode !== "battle")) continue;
      const weight = version === 3 ? (({ easy: 1, medium: 2, hard: 3, expert: 4 } as Record<string, number>)[level ?? "easy"] ?? 1) : 1;
      const points = Number(f.points?.integerValue ?? 0) * weight + Number(f.rankingAdjustment?.integerValue ?? 0);
      const categories: Exclude<StandingKey, "all">[] = [mode];
      if (level && ["easy", "medium", "apologist", "hard", "expert"].includes(level)) categories.push(level as Exclude<StandingKey, "all" | "solo" | "battle">);
      for (const category of categories) {
        const map = maps[category];
        const entry = map.get(key) ?? { name: f.denomName?.stringValue ?? key, points: 0 };
        entry.points += points;
        map.set(key, entry);
      }
    }
    token = page.nextPageToken ?? "";
  } while (token);
  const result = { all: all.entries } as Standings;
  for (const key of standingKeys.slice(1) as Exclude<StandingKey, "all">[]) {
    let previous = NaN, rank = 0;
    result[key] = [...maps[key]].map(([id, v]) => ({ key: id, ...v, rank: 0 }))
      .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
      .map((entry, index) => { if (entry.points !== previous) rank = index + 1; previous = entry.points; return { ...entry, rank }; });
  }
  return result;
}
export async function privateDenominationRank(uid: string): Promise<{ rank: number; points: number } | null> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) return null;
  let player: FireDocument;
  try { player = await firestore(`/players/${uid}`) as FireDocument; } catch { return null; }
  const key = player.fields.denomKey?.stringValue;
  if (!key || !/^[a-zA-Z0-9_-]{1,60}$/.test(key)) return null;
  let denom: FireDocument;
  try { denom = await firestore(`/denominations/${key}`) as FireDocument; } catch { return null; }
  const points = Number(denom.fields.rankingPoints?.integerValue ?? 0);
  const result = await firestore(":runAggregationQuery", { method: "POST", body: JSON.stringify({
    structuredAggregationQuery: {
      structuredQuery: { from: [{ collectionId: "denominations" }],
        where: { fieldFilter: { field: { fieldPath: "rankingPoints" }, op: "GREATER_THAN", value: { integerValue: String(points) } } } },
      aggregations: [{ alias: "above", count: {} }],
    },
  }) }) as { result?: { aggregateFields?: { above?: { integerValue?: string } } } }[];
  return { rank: Number(result[0]?.result?.aggregateFields?.above?.integerValue ?? 0) + 1, points };
}
