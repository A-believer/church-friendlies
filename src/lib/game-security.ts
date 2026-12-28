import { createHash, createSign, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { firestore } from "./admin-firestore";
import { gameQuestions, managedQuestions } from "./question-store";
import { selectQuestions } from "./question-bank";
import { LEVELS, TIME_LIMIT, LEVEL_INFO, QUESTIONS_PER_GAME, type Difficulty, type Question } from "./questions";
import { BATTLE_REVEAL_MS, BATTLE_START_DELAY_MS } from "./battle-timing";
import { roundXp, dailyRoundXp } from "./player-xp";
import { canPlayDifficulty, DIFFICULTY_UNLOCK } from "./game-unlocks";
import { ID_FIRST_WORDS, ID_WORDS, simpleGamerId, normalizeGamerId, validGamerId } from "./gamer-id";
import { currentRetention, emptyRetention, recordLearning, type Retention } from "./learning-retention";
import { sharedMissAdjustment } from "./weekly-season";
import { emptyDuelHistory, recordDuel, type DuelHistory, type DuelReview } from "./duel-history";
import { addMissedQuestions, normalizeReviewQueue, recordQuestionReview, type QuestionReviewItem } from "./question-review-state";

// All documents in gameRounds and battleQuestionSets are server-only.
type Fields = Record<string, { stringValue?: string; integerValue?: string; booleanValue?: boolean; timestampValue?: string; arrayValue?: { values?: { stringValue?: string }[] }; mapValue?: { fields: Fields } }>;
type Doc = { name: string; fields: Fields; updateTime: string };
type Result = { questionId: string; question: Question; chosen: string | null; correct: boolean; points: number; answeredAt?: number };
type GameProfile = { denomKey: string; denomName: string; denomAbbr: string; country: string };
type Round = { uid: string; profile: GameProfile; level: Difficulty; mode: "solo" | "battle"; language?: "en" | "es" | "fr"; daily?: boolean; matchId?: string; opponentUid?: string; battleStart?: number; questions: Question[]; answers: Result[]; index: number; score: number; starts: number; deadline: number; finished: boolean; awaitingNext?: boolean; activityId?: string; xpAwarded?: number };
export class GameError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const name = (path: string) => `projects/${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;
const str = (stringValue: string) => ({ stringValue });
const int = (n: number) => ({ integerValue: String(n) });
const bool = (booleanValue: boolean) => ({ booleanValue });
async function read(path: string): Promise<Doc | null> {
  try { return await firestore(`/${path}`) as Doc; }
  catch (e) { if (e instanceof Error && e.message.includes("HTTP 404")) return null; throw e; }
}
function state(doc: Doc): Round { return JSON.parse(doc.fields.state.stringValue!) as Round; }
async function commit(writes: object[]) {
  await firestore(":commit", { method: "POST", body: JSON.stringify({ writes }) });
}
function retentionState(doc: Doc | null): Retention {
  return doc?.fields.state?.stringValue ? JSON.parse(doc.fields.state.stringValue) as Retention : emptyRetention();
}
export async function learningProgress(uid: string) {
  const doc = await read(`learningRetention/${uid}`);
  return currentRetention(retentionState(doc), Date.now());
}
function reviewQueue(doc: Doc | null): QuestionReviewItem[] {
  if (!doc?.fields.state?.stringValue) return [];
  try { return normalizeReviewQueue(JSON.parse(doc.fields.state.stringValue)); } catch { return []; }
}
export async function questionReviewState(uid: string) {
  const [doc, bank] = await Promise.all([read(`questionReviewQueues/${uid}`), managedQuestions()]);
  const questions = new Map(bank.map(q => [q.id, q]));
  return { items: reviewQueue(doc).flatMap(item => {
    const question = questions.get(item.questionId);
    return question ? [{ ...item, question: { id: question.id, difficulty: question.difficulty, question: question.question,
      options: question.options, reference: question.reference, ...(question.explanation ? { explanation: question.explanation } : {}) } }] : [];
  }) };
}
export async function answerReviewQuestion(uid: string, idValue: unknown, correctValue: unknown, attempt = 0) {
  if (typeof idValue !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(idValue) || typeof correctValue !== "boolean") {
    throw new GameError(400, "Invalid review answer.");
  }
  const path = `questionReviewQueues/${uid}`;
  const doc = await read(path);
  const current = reviewQueue(doc);
  if (!current.some(item => item.questionId === idValue)) throw new GameError(404, "Review question unavailable.");
  const next = recordQuestionReview(current, idValue, correctValue);
  try { await commit([stateWrite(path, next, doc ? { updateTime: doc.updateTime } : { exists: false })]); }
  catch (error) {
    if (attempt < 3 && error instanceof Error && /Activity changed/.test(error.message)) return answerReviewQuestion(uid, idValue, correctValue, attempt + 1);
    throw error;
  }
  return questionReviewState(uid);
}
export async function friendlyHistory(uid: string): Promise<DuelHistory> {
  const doc = await read(`friendlyDuelStats/${uid}`);
  return doc?.fields.state?.stringValue ? JSON.parse(doc.fields.state.stringValue) as DuelHistory : emptyDuelHistory();
}
export async function friendlyReview(uid: string, matchId: unknown): Promise<DuelReview> {
  if (!validId(matchId)) throw new GameError(400, "Invalid duel.");
  const match = await read(`matches/${matchId}`);
  const players = match?.fields.players?.arrayValue?.values?.map(v => v.stringValue) ?? [];
  const other = players.find(p => p && p !== uid);
  if (match?.fields.kind?.stringValue !== "friendly" || players.length !== 2 || !players.includes(uid) || !other) {
    throw new GameError(403, "Duel unavailable.");
  }
  const [mine, theirs] = await Promise.all([
    read(roundPath(battleId(matchId, uid))), read(roundPath(battleId(matchId, other))),
  ]);
  if (!mine || !theirs || !state(mine).finished || !state(theirs).finished) throw new GameError(409, "Duel is incomplete.");
  const opponent = state(theirs);
  return state(mine).answers.map((a, i) => ({
    questionId: a.question.id, question: a.question.question, reference: a.question.reference, yourAnswer: a.chosen,
    friendAnswer: opponent.answers[i]?.chosen ?? null, correctAnswer: a.question.options[0],
    yourCorrect: a.correct, friendCorrect: Boolean(opponent.answers[i]?.correct),
  }));
}
function stateWrite(path: string, value: unknown, precondition: object) {
  const fields: Record<string, object> = { state: str(JSON.stringify(value)) };
  if (path.startsWith("gameRounds/")) {
    const round = value as Round;
    const now = Date.now();
    fields.adminUpdatedAt = { timestampValue: new Date(now).toISOString() };
    fields.adminActiveUntil = { timestampValue: new Date(round.finished ? 0 : round.awaitingNext ? now + 120_000 : round.deadline + 5000).toISOString() };
    fields.adminSummary = str(JSON.stringify({ uid: round.uid, denomination: round.profile.denomName,
      mode: round.mode, level: round.level, finished: round.finished, score: round.score, questionsAnswered: round.index }));
  }
  return { update: { name: name(path), fields }, currentDocument: precondition };
}
function adminEventWrite(id: string, kind: "started" | "completed", round: Round) {
  return { update: { name: name(`adminGameEvents/${id}-${kind}`), fields: {
    uid: str(round.uid), denomination: str(round.profile.denomName), mode: str(round.mode),
    level: str(round.level), kind: str(kind), score: int(round.score),
  } }, updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
    currentDocument: { exists: false } };
}
function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) { const j = randomInt(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
async function select(level: Difficulty, previousIds = new Set<string>(), language: "en" | "es" | "fr" = "en", builtInOnly = false) {
  const bank = await gameQuestions();
  const active = bank.filter(q => !("deleted" in q && q.deleted)
    && (language === "en" && !builtInOnly || "source" in q && q.source === "built-in"));
  const unused = active.filter(q => q.difficulty === level && !previousIds.has(q.id));
  const chosen = selectQuestions(unused.length >= QUESTIONS_PER_GAME ? unused : active, level);
  if (chosen.length !== QUESTIONS_PER_GAME) throw new GameError(503, "Questions unavailable.");
  return chosen.map(q => ({ ...q, options: [q.options[0], ...shuffled(q.options.slice(1))] as Question["options"] }));
}
function publicQuestion(q: Question) {
  return { id: q.id, difficulty: q.difficulty, question: q.question, options: shuffled(q.options) };
}
function view(id: string, r: Round) {
  return { roundId: id, score: r.score, index: r.index, finished: r.finished, awaitingNext: Boolean(r.awaitingNext), answers: r.answers,
    question: r.finished || r.awaitingNext || Date.now() < r.starts ? null : publicQuestion(r.questions[r.index]), deadline: r.deadline, starts: r.starts, serverNow: Date.now() };
}
export const validId = (id: unknown): id is string => typeof id === "string" && /^[a-zA-Z0-9]{20}$/.test(id);
const roundPath = (id: string) => `gameRounds/${id}`;
const battleId = (matchId: string, uid: string) => digest(`battle:${matchId}:${uid}`).slice(0, 20);
type Identity = { gamerId: string; referrerUid?: string; referralState?: "pending" | "rewarded" | "rejected" | "reversed";
  suspended?: boolean; linkedAt?: string; rewardedAt?: string; rewardXp?: number; namedId?: boolean; idNoticePending?: boolean };
export const REFERRAL_XP = 100;
const identityPath = (uid: string) => `playerIdentity/${uid}`;
function identity(doc: Doc): Identity { return JSON.parse(doc.fields.state.stringValue!) as Identity; }
type ReferralSettings = { enabled: boolean; xp: number };
const settingsPath = "referralSettings/current";
async function settingsSnapshot() {
  const doc = await read(settingsPath);
  const settings: ReferralSettings = doc ? JSON.parse(doc.fields.state.stringValue!) : { enabled: true, xp: REFERRAL_XP };
  return { doc, settings };
}
async function referralSettings() { return (await settingsSnapshot()).settings; }
function guard(path: string, doc: Doc) {
  return { update: { name: name(path), fields: {} }, updateMask: { fieldPaths: [] }, currentDocument: { updateTime: doc.updateTime } };
}
function settingsGuard(snapshot: Awaited<ReturnType<typeof settingsSnapshot>>) {
  return snapshot.doc ? guard(settingsPath, snapshot.doc) : stateWrite(settingsPath, snapshot.settings, { exists: false });
}
const timestamp = () => new Date().toISOString();

export async function getPlayerIdentity(uid: string): Promise<{ gamerId: string; assigned: boolean; simplified: boolean; referralState?: string; referrals: number; referralEnabled: boolean; referralXp: number; suspended: boolean }> {
  let doc = await read(identityPath(uid));
  const hadId = Boolean(doc && identity(doc).gamerId);
  for (let attempt = 0; (!doc || !simpleGamerId(identity(doc).gamerId)) && attempt < 32; attempt++) {
    const gamerId = `${ID_FIRST_WORDS[randomInt(ID_FIRST_WORDS.length)]}-${ID_WORDS[randomInt(ID_WORDS.length)]}-${String(randomInt(1000)).padStart(3, "0")}`;
    const old = doc ? identity(doc) : null;
    try {
      await commit([
        stateWrite(identityPath(uid), { ...old, gamerId, ...(old?.gamerId ? { idNoticePending: true } : {}) }, doc ? { updateTime: doc.updateTime } : { exists: false }),
        stateWrite(`gamerIds/${gamerId}`, { uid }, { exists: false }),
      ]);
    } catch (e) {
      doc = await read(identityPath(uid));
      if (attempt === 31) throw e;
      continue;
    }
    doc = await read(identityPath(uid));
  }
  if (!doc || !simpleGamerId(identity(doc).gamerId)) throw new GameError(503, "Profile ID unavailable.");
  const data = identity(doc);
  const [xp, settings] = await Promise.all([read(`playerXp/${uid}`), referralSettings()]);
  return { gamerId: data.gamerId, assigned: !hadId, simplified: Boolean(data.idNoticePending), referralState: data.referralState, referrals: Number(xp?.fields.referrals?.integerValue ?? 0),
    referralEnabled: settings.enabled, referralXp: settings.xp, suspended: Boolean(data.suspended) };
}

export async function acknowledgeProfileId(uid: string) {
  const doc = await read(identityPath(uid));
  if (!doc) throw new GameError(404, "Profile not found.");
  const data = identity(doc);
  if (data.idNoticePending) await commit([stateWrite(identityPath(uid), { ...data, idNoticePending: false }, { updateTime: doc.updateTime })]);
}

// Recovery credentials live outside the public referral identity and are never returned by lookup.
export async function createRecoveryKey(uid: string, rotate = false) {
  const path = `profileRecovery/${uid}`;
  const existing = await read(path);
  if (existing && !rotate) return { key: null };
  const key = randomBytes(32).toString("base64url");
  await commit([stateWrite(path, { hash: digest(key) }, existing ? { updateTime: existing.updateTime } : { exists: false })]);
  return { key };
}

export async function resumeProfile(id: unknown, key: unknown) {
  const invalid = () => new GameError(401, "Profile ID or recovery key is incorrect.");
  if (typeof id !== "string" || !validGamerId(normalizeGamerId(id))
    || typeof key !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(key)) throw invalid();
  const mapping = await read(`gamerIds/${normalizeGamerId(id)}`);
  const uid = mapping ? (JSON.parse(mapping.fields.state.stringValue!) as { uid?: string }).uid : undefined;
  if (!uid || typeof uid !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) throw invalid();
  const recovery = await read(`profileRecovery/${uid}`);
  const hash = recovery ? JSON.parse(recovery.fields.state.stringValue!).hash as string : "";
  if (!/^[a-f0-9]{64}$/.test(hash) || !timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(digest(key), "hex"))) throw invalid();
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("Identity service unavailable.");
  const account = JSON.parse(raw) as { project_id: string; client_email: string; private_key: string };
  if (!account.client_email || !account.private_key || account.project_id !== process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) throw new Error("Invalid identity configuration.");
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const payload = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
    iss: account.client_email, sub: account.client_email,
    aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit",
    iat: now, exp: now + 3600, uid,
  })}`;
  const signature = createSign("RSA-SHA256").update(payload).sign(account.private_key.replace(/\\n/g, "\n"), "base64url");
  return { token: `${payload}.${signature}` };
}

export async function claimReferral(uid: string, code: unknown, createdAt: number | null) {
  if (typeof code !== "string" || !validGamerId(normalizeGamerId(code))) throw new GameError(400, "Enter a valid gamer ID.");
  code = normalizeGamerId(code);
  const config = await settingsSnapshot();
  if (!config.settings.enabled) throw new GameError(403, "Referrals are currently paused.");
  if (!createdAt || createdAt > Date.now() + 60_000 || Date.now() - createdAt > 86400_000) {
    throw new GameError(403, "Referral codes are for new accounts within their first 24 hours.");
  }
  await getPlayerIdentity(uid);
  const [mine, target, xp] = await Promise.all([read(identityPath(uid)), read(`gamerIds/${code}`), read(`playerXp/${uid}`)]);
  if (!mine || !target) throw new GameError(404, "Gamer ID not found.");
  const data = identity(mine);
  const referrerUid = JSON.parse(target.fields.state.stringValue!).uid as string;
  if (!referrerUid || referrerUid === uid) throw new GameError(400, "You cannot use your own gamer ID.");
  const inviter = await read(identityPath(referrerUid));
  if (!inviter || identity(inviter).suspended) throw new GameError(403, "This gamer ID is unavailable for referrals.");
  if (data.referrerUid) {
    if (data.referrerUid === referrerUid) return { referralState: data.referralState };
    throw new GameError(409, "A referral is already linked to this account.");
  }
  if (Number(xp?.fields.games?.integerValue ?? 0) > 0) throw new GameError(409, "Referral must be linked before your first completed game.");
  const next: Identity = { ...data, referrerUid, referralState: "pending", linkedAt: timestamp() };
  try {
    await commit([
      stateWrite(identityPath(uid), next, { updateTime: mine.updateTime }),
      guard(identityPath(referrerUid), inviter), settingsGuard(config),
      { update: { name: name(`playerXp/${uid}`), fields: xp ? {} : { xp: int(0), games: int(0) } },
        ...(xp ? { updateMask: { fieldPaths: [] } } : {}),
        currentDocument: xp ? { updateTime: xp.updateTime } : { exists: false } },
    ]);
  } catch (e) {
    const latest = await read(identityPath(uid));
    if (latest && identity(latest).referrerUid === referrerUid) return { referralState: identity(latest).referralState };
    throw e;
  }
  return { referralState: "pending" };
}

// Admin operations use the same documents and atomic writes as automatic rewards.
type ListedDoc = { name: string; fields: Fields; updateTime: string };
const validUid = (uid: string) => /^[A-Za-z0-9_-]{1,128}$/.test(uid);
function auditWrite(action: string, target: string, reason: string, details: object = {}) {
  const id = randomBytes(12).toString("hex");
  return { update: { name: name(`referralAdminAudit/${id}`), fields: {
    action: str(action), target: str(target), reason: str(reason), details: str(JSON.stringify(details)),
  } }, updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } };
}
export async function adminReferralReport(pageToken = "", auditToken = "", search = "") {
  if (pageToken.length > 4096 || auditToken.length > 4096 || search.length > 128) throw new GameError(400, "Invalid search or page token.");
  const query = search.trim().toUpperCase();
  const codeDoc = query && validGamerId(query) ? await read(`gamerIds/${query}`) : null;
  const searchUid = codeDoc ? (JSON.parse(codeDoc.fields.state.stringValue!) as { uid: string }).uid : "";
  async function list() {
    let token = pageToken;
    const docs: ListedDoc[] = [];
    for (let scan = 0; scan < (query ? 4 : 1); scan++) {
      const params = new URLSearchParams({ pageSize: "50" });
      if (token) params.set("pageToken", token);
      const page = await firestore(`/playerIdentity?${params}`) as { documents?: ListedDoc[]; nextPageToken?: string };
      docs.push(...(page.documents ?? []).filter(d => {
        if (!query) return true;
        const i = identity(d);
        const uid = d.name.split("/").at(-1);
        return [uid, i.gamerId, i.referrerUid, i.referralState, searchUid && (i.referrerUid === searchUid || uid === searchUid) ? searchUid : ""]
          .some(v => v && (v.toUpperCase().includes(query) || (searchUid && v === searchUid)));
      }));
      token = page.nextPageToken ?? "";
      if (!token) break;
    }
    return { documents: docs, nextPageToken: token };
  }
  const auditParams = new URLSearchParams({ pageSize: "20", orderBy: "createdAt desc" });
  if (auditToken) auditParams.set("pageToken", auditToken);
  async function count(collectionId: string) {
    const result = await firestore(":runAggregationQuery", { method: "POST", body: JSON.stringify({
      structuredAggregationQuery: { structuredQuery: { from: [{ collectionId }] }, aggregations: [{ alias: "total", count: {} }] },
    }) }) as { result?: { aggregateFields?: { total?: { integerValue?: string } } } }[];
    return Number(result[0]?.result?.aggregateFields?.total?.integerValue ?? 0);
  }
  const [settings, identities, audit, totals] = await Promise.all([
    referralSettings(),
    list(),
    firestore(`/referralAdminAudit?${auditParams}`) as Promise<{ documents?: ListedDoc[]; nextPageToken?: string }>,
    Promise.all([count("playerIdentity"), count("referralAdminAudit")]),
  ]);
  const rows = await Promise.all((identities.documents ?? []).map(async d => {
    const i = identity(d);
    const uid = d.name.split("/").at(-1)!;
    const reward = !i.rewardXp && (i.referralState === "rewarded" || i.referralState === "reversed") ? await read(`referralRewards/${uid}`) : null;
    return { uid, ...i, rewardXp: i.rewardXp ?? Number(reward?.fields.xp?.integerValue ?? 0),
      rewardedAt: i.rewardedAt ?? reward?.fields.createdAt?.timestampValue };
  }));
  return { settings, identityTotal: totals[0], auditTotal: totals[1], nextPageToken: identities.nextPageToken ?? "", auditNextPageToken: audit.nextPageToken ?? "", rows,
    audit: (audit.documents ?? []).map(d => ({ id: d.name.split("/").at(-1)!, action: d.fields.action?.stringValue ?? "",
    target: d.fields.target?.stringValue ?? "", reason: d.fields.reason?.stringValue ?? "", details: d.fields.details?.stringValue ?? "", createdAt: d.fields.createdAt?.timestampValue ?? "" })) };
}
export async function adminReferralAction(action: string, target: string, reason: string, settings?: ReferralSettings) {
  if (!reason || reason.length > 300) throw new GameError(400, "A reason of up to 300 characters is required.");
  if (action === "settings") {
    if (!settings || typeof settings.enabled !== "boolean" || !Number.isInteger(settings.xp) || settings.xp < 1 || settings.xp > 10000)
      throw new GameError(400, "Reward must be between 1 and 10,000 XP.");
    const current = await read(settingsPath);
    const clean = { enabled: settings.enabled, xp: settings.xp };
    await commit([stateWrite(settingsPath, clean, current ? { updateTime: current.updateTime } : { exists: false }),
      auditWrite(action, "global", reason, clean)]);
    return;
  }
  if (!validUid(target)) throw new GameError(400, "Invalid player ID.");
  const doc = await read(identityPath(target));
  if (!doc) throw new GameError(404, "Player identity not found.");
  const data = identity(doc);
  if (action === "suspend" || action === "restore") {
    await commit([stateWrite(identityPath(target), { ...data, suspended: action === "suspend" }, { updateTime: doc.updateTime }),
      auditWrite(action, target, reason)]);
    return;
  }
  if (action === "reject") {
    if (data.referralState !== "pending") throw new GameError(409, "Only pending referrals can be rejected.");
    await commit([stateWrite(identityPath(target), { ...data, referralState: "rejected" }, { updateTime: doc.updateTime }),
      auditWrite(action, target, reason)]);
    return;
  }
  if (!data.referrerUid) throw new GameError(409, "This player has no linked referral.");
  const inviter = await read(identityPath(data.referrerUid));
  if (!inviter) throw new GameError(409, "Inviter identity not found.");
  const xpDoc = await read(`playerXp/${data.referrerUid}`);
  const xpWrite = (xp: number, count: number) => ({ update: { name: name(`playerXp/${data.referrerUid}`), fields: {} },
    updateMask: { fieldPaths: [] }, ...(xpDoc ? { currentDocument: { updateTime: xpDoc.updateTime } } : { currentDocument: { exists: false } }),
    updateTransforms: [{ fieldPath: "xp", increment: int(xp) }, { fieldPath: "referrals", increment: int(count) },
      { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }] });
  if (action === "approve") {
    const snapshot = await settingsSnapshot();
    const config = snapshot.settings;
    if (data.referralState !== "pending" || !config.enabled || identity(inviter).suspended)
      throw new GameError(409, "Referral must be pending and the program and inviter must be active.");
    await commit([stateWrite(identityPath(target), { ...data, referralState: "rewarded", rewardedAt: timestamp(), rewardXp: config.xp }, { updateTime: doc.updateTime }),
      guard(identityPath(data.referrerUid), inviter), settingsGuard(snapshot),
      xpWrite(config.xp, 1), { update: { name: name(`referralRewards/${target}`), fields: {
        referrerUid: str(data.referrerUid), referredUid: str(target), xp: int(config.xp), status: str("rewarded"),
      } }, updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } },
      auditWrite(action, target, reason, { xp: config.xp })]);
    return;
  }
  if (action === "reverse") {
    const reward = await read(`referralRewards/${target}`);
    const amount = Number(reward?.fields.xp?.integerValue ?? 0);
    if (data.referralState !== "rewarded" || !reward || amount < 1 || !xpDoc
      || Number(xpDoc.fields.xp?.integerValue ?? 0) < amount || Number(xpDoc.fields.referrals?.integerValue ?? 0) < 1)
      throw new GameError(409, "Reward cannot be reversed safely.");
    await commit([stateWrite(identityPath(target), { ...data, referralState: "reversed" }, { updateTime: doc.updateTime }),
      xpWrite(-amount, -1), { update: { name: name(`referralRewards/${target}`), fields: { status: str("reversed") } },
        updateMask: { fieldPaths: ["status"] }, currentDocument: { updateTime: reward.updateTime } },
      auditWrite(action, target, reason, { xp: -amount })]);
    return;
  }
  throw new GameError(400, "Unknown referral action.");
}
async function requireDifficulty(uid: string, level: Difficulty) {
  if (DIFFICULTY_UNLOCK[level] <= 1) return;
  const xp = await read(`playerXp/${uid}`);
  if (!canPlayDifficulty(level, Number(xp?.fields.xp?.integerValue ?? 0))) {
    throw new GameError(403, `Reach player level ${DIFFICULTY_UNLOCK[level]} to unlock this difficulty.`);
  }
}
function validateProfile(profile: unknown): GameProfile {
  if (profile === undefined || profile === null) return { denomKey: "guest", denomName: "Guest", denomAbbr: "GUEST", country: "Unknown" };
  if (!profile || typeof profile !== "object") throw new GameError(400, "Invalid profile.");
  const p = profile as Record<string, unknown>;
  const clean = (v: unknown, max: number): v is string => typeof v === "string" && v.trim() === v && v.length > 0 && v.length <= max;
  if (typeof p.denomKey !== "string" || !/^[a-zA-Z0-9_-]{1,60}$/.test(p.denomKey)
    || !clean(p.denomName, 60) || !clean(p.denomAbbr, 60) || !clean(p.country, 80)) {
    throw new GameError(400, "Invalid profile.");
  }
  return { denomKey: p.denomKey, denomName: p.denomName, denomAbbr: p.denomAbbr, country: p.country };
}

type Consent = { accepted: string[]; declined: boolean; startsAt: number | null };
type Rematch = { available: boolean; accepted: string[]; declined: boolean; matchId: string | null };

// Only the two players in a completed battle can request its next match.
export async function battleRematch(uid: string, matchId: unknown, decision: unknown, attempt = 0): Promise<Rematch> {
  if (!validId(matchId) || !["status", "accept", "decline"].includes(String(decision))) {
    throw new GameError(400, "Invalid rematch request.");
  }
  const match = await read(`matches/${matchId}`);
  const players = match?.fields.players?.arrayValue?.values?.map(v => v.stringValue) ?? [];
  if (!match || players.length !== 2 || !players[0] || !players[1] || players[0] === players[1] || !players.includes(uid)) {
    throw new GameError(403, "Match unavailable.");
  }
  const level = match.fields.level?.stringValue as Difficulty;
  if (!LEVELS.includes(level)) throw new GameError(400, "Invalid match level.");
  const rounds = await Promise.all(players.map(p => read(roundPath(battleId(matchId, p!)))));
  const completed = rounds.map(doc => doc ? state(doc) : null);
  const lastAnswer = Math.max(...completed.map(r => r?.answers.at(-1)?.answeredAt ?? 0));
  const available = completed.every(r => r?.finished && r.matchId === matchId) && lastAnswer > 0 && Date.now() - lastAnswer < 600_000;
  const path = `battleRematches/${matchId}`;
  const doc = await read(path);
  const rematch: Rematch = doc ? JSON.parse(doc.fields.state.stringValue!) : { available, accepted: [], declined: false, matchId: null };
  rematch.available = available || Boolean(rematch.matchId);
  if (decision === "status" || rematch.matchId || rematch.declined) return rematch;
  if (!available) throw new GameError(409, "This battle is no longer available for a rematch.");
  if (decision === "accept" && rematch.accepted.includes(uid)) return rematch;
  if (decision === "decline") rematch.declined = true;
  else rematch.accepted.push(uid);

  const writes: object[] = [];
  if (players.every(p => p && rematch.accepted.includes(p))) {
    const nextId = digest(`rematch:${matchId}`).slice(0, 20);
    const startsAt = Date.now() + 20_000;
    rematch.matchId = nextId;
    writes.push({ update: { name: name(`matches/${nextId}`), fields: {
      players: match.fields.players, info: match.fields.info, questionIds: { arrayValue: { values: [] } },
      level: str(level), seed: str(nextId), rematchOf: str(matchId), startsAt: { timestampValue: new Date(startsAt).toISOString() },
      ...(match.fields.kind?.stringValue === "friendly" ? { kind: str("friendly") } : {}),
      expireAt: { timestampValue: new Date(startsAt + 86_400_000).toISOString() },
    } }, updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } });
  }
  writes.push(stateWrite(path, rematch, doc ? { updateTime: doc.updateTime } : { exists: false }));
  try { await commit(writes); }
  catch (e) {
    if (attempt < 5 && e instanceof Error && /Activity changed/.test(e.message)) return battleRematch(uid, matchId, decision, attempt + 1);
    throw e;
  }
  return rematch;
}

export async function battleConsent(uid: string, matchId: unknown, decision: unknown, attempt = 0): Promise<Consent> {
  if (!validId(matchId) || !["status", "accept", "decline"].includes(String(decision))) throw new GameError(400, "Invalid battle request.");
  const match = await read(`matches/${matchId}`);
  const players = match?.fields.players?.arrayValue?.values?.map(v => v.stringValue) ?? [];
  if (!match || players.length !== 2 || new Set(players).size !== 2 || !players.includes(uid)) throw new GameError(403, "Match unavailable.");
  const keys = players.map(p => p && match.fields.info?.mapValue?.fields?.[p]?.mapValue?.fields?.denomKey?.stringValue);
  if (match.fields.kind?.stringValue !== "friendly" && (!keys[0] || keys[0] !== keys[1])) {
    throw new GameError(400, "This match does not need confirmation.");
  }
  const path = `battleConsents/${matchId}`;
  const doc = await read(path);
  const consent: Consent = doc ? JSON.parse(doc.fields.state.stringValue!) : { accepted: [], declined: false, startsAt: null };
  const created = Date.parse(match.fields.createdAt?.timestampValue ?? "");
  if (!Number.isFinite(created) || (!consent.startsAt && Date.now() - created > 300_000)) throw new GameError(409, "Match expired. Find another opponent.");
  if (decision === "status" || consent.declined || consent.startsAt || (decision === "accept" && consent.accepted.includes(uid))) return consent;
  if (decision === "decline") consent.declined = true;
  else {
    consent.accepted.push(uid);
    if (players.every(p => p && consent.accepted.includes(p))) consent.startsAt = Date.now() + 15_000;
  }
  try { await commit([stateWrite(path, consent, doc ? { updateTime: doc.updateTime } : { exists: false })]); }
  catch (e) {
    if (attempt < 5 && e instanceof Error && /Activity changed/.test(e.message)) return battleConsent(uid, matchId, decision, attempt + 1);
    throw e;
  }
  return consent;
}

export async function startRound(uid: string, level: unknown, matchId?: unknown, profile?: unknown, daily = false, languageValue?: unknown) {
  const language = languageValue === "es" || languageValue === "fr" ? languageValue : "en";
  const gameProfile = validateProfile(profile);
  if (daily && (matchId !== undefined || level !== "easy")) throw new GameError(400, "Invalid daily challenge.");
  if (!LEVELS.includes(level as Difficulty) && matchId === undefined) throw new GameError(400, "Invalid level.");
  let difficulty = level as Difficulty;
  let id = randomBytes(10).toString("hex");
  let questions: Question[];
  let battleStart: number | undefined;
  let opponentUid: string | undefined;
  if (daily) {
    const day = new Date().toISOString().slice(0, 10);
    id = digest(`daily:${language}:${day}:${uid}`).slice(0, 20);
    const existing = await read(roundPath(id));
    if (existing) return view(id, state(existing));
    const setPath = `dailyQuestionSets/mixed-v1-${language}-${day}`;
    let set = await read(setPath);
    if (!set) {
      const selected = shuffled((await Promise.all(LEVELS.map(async level => (await select(level, new Set(), language))[0]))));
      try { await commit([stateWrite(setPath, selected, { exists: false })]); }
      catch (e) { if (!(await read(setPath))) throw e; }
      set = await read(setPath);
    }
    if (!set) throw new GameError(503, "Daily challenge unavailable.");
    questions = JSON.parse(set.fields.state.stringValue!) as Question[];
  } else if (matchId !== undefined) {
    if (!validId(matchId)) throw new GameError(400, "Invalid match.");
    const match = await read(`matches/${matchId}`);
    const players = match?.fields.players?.arrayValue?.values?.map(v => v.stringValue) ?? [];
    if (!match || players.length !== 2 || new Set(players).size !== 2 || !players.includes(uid)) throw new GameError(403, "Match unavailable.");
    opponentUid = players.find(player => player !== uid);
    const otherChurch = opponentUid ? match.fields.info?.mapValue?.fields?.[opponentUid]?.mapValue?.fields?.denomKey?.stringValue : undefined;
    if (!otherChurch) throw new GameError(403, "Opponent church unavailable.");
    if (match.fields.info?.mapValue?.fields?.[uid]?.mapValue?.fields?.denomKey?.stringValue !== gameProfile.denomKey) {
      throw new GameError(403, "Your church does not match this battle.");
    }
    difficulty = match.fields.level?.stringValue as Difficulty;
    if (!LEVELS.includes(difficulty)) throw new GameError(400, "Invalid match level.");
    await requireDifficulty(uid, difficulty);
    id = battleId(matchId, uid);
    const existing = await read(roundPath(id));
    if (existing) return view(id, state(existing));
    const rematchStart = match.fields.rematchOf?.stringValue ? Date.parse(match.fields.startsAt?.timestampValue ?? "") : NaN;
    let created = Number.isFinite(rematchStart) ? rematchStart - BATTLE_START_DELAY_MS : Date.parse(match.fields.createdAt?.timestampValue ?? "");
    if ((otherChurch === gameProfile.denomKey || match.fields.kind?.stringValue === "friendly") && !Number.isFinite(rematchStart)) {
      const consent = await battleConsent(uid, matchId, "status");
      if (consent.declined || !consent.startsAt) throw new GameError(409, "Both players must confirm this battle.");
      created = consent.startsAt - BATTLE_START_DELAY_MS;
    }
    if (!Number.isFinite(created) || Date.now() - created > 120_000) throw new GameError(409, "Match expired.");
    battleStart = created + BATTLE_START_DELAY_MS;
    const setPath = `battleQuestionSets/${matchId}`;
    let set = await read(setPath);
    if (!set) {
      const previousId = match.fields.rematchOf?.stringValue;
      const previous = previousId && validId(previousId) ? await read(`battleQuestionSets/${previousId}`) : null;
      const previousQuestions = previous ? JSON.parse(previous.fields.state.stringValue!) as Question[] : [];
      const selected = await select(difficulty, new Set(previousQuestions.map(q => q.id)), language, true);
      try { await commit([stateWrite(setPath, selected, { exists: false })]); }
      catch (e) { if (!(await read(setPath))) throw e; }
      set = await read(setPath);
    }
    if (!set) throw new GameError(503, "Match unavailable.");
    questions = JSON.parse(set.fields.state.stringValue!) as Question[];
  } else {
    await requireDifficulty(uid, difficulty);
    questions = await select(difficulty, new Set(), language);
  }
  const now = Date.now();
  const starts = battleStart ?? now;
  const r: Round = { uid, profile: gameProfile, level: difficulty, mode: matchId ? "battle" : "solo", language,
    ...(daily ? { daily: true } : {}),
    ...(matchId ? { matchId: matchId as string, battleStart, opponentUid } : {}), questions, answers: [], index: 0, score: 0, starts,
    deadline: starts + TIME_LIMIT[daily ? questions[0].difficulty : difficulty] * 1000, finished: false };
  // Serialize starts per account to limit rapid question harvesting.
  const throttlePath = `gameStartLimits/${digest(uid)}`;
  const throttle = await read(throttlePath);
  const last = Number(throttle?.fields.at?.integerValue ?? 0);
  if (now - last < 3000) throw new GameError(429, "Please wait before starting another game.");
  try {
    await commit([
      stateWrite(roundPath(id), r, { exists: false }),
      adminEventWrite(id, "started", r),
      { update: { name: name(throttlePath), fields: { at: int(now) } },
        currentDocument: throttle ? { updateTime: throttle.updateTime } : { exists: false } },
    ]);
  } catch (e) {
    if (matchId || daily) { const existing = await read(roundPath(id)); if (existing) return view(id, state(existing)); }
    throw e;
  }
  return view(id, r);
}
export async function answerRound(uid: string, id: unknown, index: unknown, choice: unknown) {
  if (!validId(id) || !Number.isInteger(index) || !(choice === null || typeof choice === "string")) throw new GameError(400, "Invalid answer.");
  const doc = await read(roundPath(id));
  if (!doc) throw new GameError(404, "Round not found.");
  const r = state(doc);
  if (r.uid !== uid) throw new GameError(403, "Round unavailable.");
  if (index === r.index - 1 && r.answers?.[index as number]) {
    return { ...view(id, r), result: r.answers[index as number] };
  }
  if (r.finished || index !== r.index) throw new GameError(409, "Answer already submitted.");
  const now = Date.now();
  if (r.awaitingNext || now < r.starts) throw new GameError(409, "Question has not started.");
  const q = r.questions[r.index];
  if (choice !== null && !q.options.includes(choice)) throw new GameError(400, "Invalid choice.");
  const chosen = now > r.deadline + 1000 ? null : choice;
  const correct = chosen === q.options[0];
  const points = correct ? LEVEL_INFO[r.daily ? q.difficulty : r.level].weight : 0;
  const result = { questionId: q.id, question: q, chosen, correct, points,
    ...(r.mode === "battle" ? { answeredAt: Math.min(now, r.deadline) } : {}) };
  r.answers.push(result);
  r.score += points;
  r.index++;
  r.finished = r.index === QUESTIONS_PER_GAME;
  if (!r.finished) {
    if (r.battleStart !== undefined) {
      r.starts = r.deadline + BATTLE_REVEAL_MS;
      r.deadline = r.starts + TIME_LIMIT[r.level] * 1000;
    } else {
      // Solo players can read the explanation before starting the next clock.
      r.awaitingNext = true;
      r.starts = 0;
      r.deadline = 0;
    }
  }
  const writes: object[] = [stateWrite(roundPath(id), r, { updateTime: doc.updateTime })];
  if (r.matchId) writes.push({ update: { name: name(`matches/${r.matchId}/progress/${uid}`),
    fields: { index: int(r.index), score: int(r.score), correct: int(r.score / LEVEL_INFO[r.level].weight), done: bool(r.finished) } },
    updateTransforms: [{ fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }] });
  await commit(writes);
  return { ...view(id, r), result };
}

export async function resumeRound(uid: string, id: unknown) {
  if (!validId(id)) throw new GameError(400, "Invalid round.");
  const doc = await read(roundPath(id));
  if (!doc || state(doc).uid !== uid) throw new GameError(403, "Round unavailable.");
  const r = state(doc);
  if (r.matchId && r.index > 0) {
    const match = r.opponentUid ? null : await read(`matches/${r.matchId}`);
    const other = r.opponentUid ?? match?.fields.players?.arrayValue?.values?.map(v => v.stringValue).find(v => v && v !== uid);
    const opponent = other ? await read(roundPath(battleId(r.matchId, other))) : null;
    const index = r.index - 1;
    const theirs = opponent ? state(opponent).answers[index] : undefined;
    const mine = r.answers[index];
    if (theirs && mine?.answeredAt !== undefined && theirs.answeredAt !== undefined && !r.finished) {
      const earlier = Math.max(mine.answeredAt, theirs.answeredAt) + BATTLE_REVEAL_MS;
      if (earlier < r.starts) {
        r.starts = earlier;
        r.deadline = earlier + TIME_LIMIT[r.level] * 1000;
        try { await commit([stateWrite(roundPath(id), r, { updateTime: doc.updateTime })]); }
        catch {
          const latest = await read(roundPath(id));
          if (!latest) throw new GameError(409, "Round changed. Please retry.");
          return { ...view(id, state(latest)), opponentAnswer: { index, choice: theirs.chosen } };
        }
      }
    }
    return { ...view(id, r), opponentAnswer: theirs ? { index, choice: theirs.chosen } : null };
  }
  if (r.mode === "solo" && r.awaitingNext && !r.finished) {
    r.awaitingNext = false;
    r.starts = Date.now();
    r.deadline = r.starts + TIME_LIMIT[r.daily ? r.questions[r.index].difficulty : r.level] * 1000;
    try {
      await commit([stateWrite(roundPath(id), r, { updateTime: doc.updateTime })]);
    } catch (e) {
      // A repeated continue request may have already started the next question.
      const latest = await read(roundPath(id));
      if (!latest || state(latest).awaitingNext) throw e;
      return view(id, state(latest));
    }
  }
  return view(id, r);
}

export async function finishRound(uid: string, id: unknown, profileValue?: unknown, attempt = 0): Promise<{ activityId: string; xp: number; awarded: boolean }> {
  if (!validId(id)) throw new GameError(400, "Invalid game.");
  const doc = await read(roundPath(id));
  if (!doc) throw new GameError(404, "Round not found.");
  const r = state(doc);
  if (r.uid !== uid) throw new GameError(403, "Round unavailable.");
  const requestedProfile = profileValue === undefined ? r.profile : validateProfile(profileValue);
  const p = validateProfile(requestedProfile);
  if (!r.finished) throw new GameError(409, "Round is incomplete.");
  const correct = r.answers.filter(a => a.correct).length;
  let xp = r.daily ? dailyRoundXp(correct, r.score) : roundXp(LEVEL_INFO[r.level].weight, correct);
  if (r.activityId) return { activityId: r.activityId, xp: r.xpAwarded ?? 0, awarded: false };
  r.profile = p;
  let won = false;
  let friendly = false;
  const duelWrites: object[] = [];
  let rankingAdjustment = 0;
  const penaltyWrites: object[] = [];
  if (r.matchId) {
    const match = await read(`matches/${r.matchId}`);
    const players = match?.fields.players?.arrayValue?.values?.map(v => v.stringValue) ?? [];
    const other = players.find(v => v && v !== uid);
    if (!other) throw new GameError(409, "Opponent unavailable.");
    const opponent = await read(roundPath(battleId(r.matchId, other)));
    if (!opponent || !state(opponent).finished) throw new GameError(409, "Opponent has not finished.");
    const opponentRound = state(opponent);
    won = r.score > opponentRound.score;
    friendly = match?.fields.kind?.stringValue === "friendly";
    if (friendly && match) {
      const path = `friendlyDuelStats/${uid}`;
      const statsDoc = await read(path);
      const stats = statsDoc ? JSON.parse(statsDoc.fields.state.stringValue!) as DuelHistory : emptyDuelHistory();
      const date = new Date().toISOString();
      if (stats.xpDay === date.slice(0, 10) && stats.xpCount >= 3) xp = 0;
      const previousId = match.fields.rematchOf?.stringValue;
      let comeback = false;
      if (previousId && validId(previousId) && won) {
        const [previousMine, previousOther] = await Promise.all([
          read(roundPath(battleId(previousId, uid))), read(roundPath(battleId(previousId, other))),
        ]);
        comeback = Boolean(previousMine && previousOther && state(previousMine).score < state(previousOther).score);
      }
      const opponentName = match.fields.info?.mapValue?.fields?.[other]?.mapValue?.fields?.displayName?.stringValue;
      const next = recordDuel(stats, {
        matchId: r.matchId, opponent: opponentName?.slice(0, 40) || "Friend", level: r.level,
        correct, opponentCorrect: opponentRound.answers.filter(a => a.correct).length,
        outcome: won ? "win" : r.score < opponentRound.score ? "loss" : "draw", date, xp,
      }, comeback);
      duelWrites.push(stateWrite(path, next, statsDoc ? { updateTime: statsDoc.updateTime } : { exists: false }));
    }
    const adjustment = friendly ? 0 : sharedMissAdjustment(p.denomKey === opponentRound.profile.denomKey,
      r.answers, opponentRound.answers, LEVEL_INFO[r.level].weight);
    if (adjustment < 0) {
      // Charge the shared church once, even when both players finish together.
      const path = `battlePenalties/${r.matchId}`;
      if (!(await read(path))) {
        rankingAdjustment = adjustment;
        penaltyWrites.push({ update: { name: name(path), fields: { activityId: str(id), points: int(adjustment) } },
          currentDocument: { exists: false } });
      }
    }
  }
  const attributed = p.denomKey !== "guest";
  const denomPath = `denominations/${p.denomKey}`;
  const denom = friendly || !attributed ? null : await read(denomPath);
  const denomName = denom?.fields.name?.stringValue ?? p.denomName;
  const denomAbbr = denom?.fields.abbr?.stringValue ?? p.denomAbbr;
  const activity = {
    uid: str(uid), denomKey: str(p.denomKey), denomName: str(denomName), denomAbbr: str(denomAbbr),
    country: str(p.country), mode: str(r.mode), points: int(r.score), rankingAdjustment: int(rankingAdjustment), scoringVersion: int(6),
    level: str(r.daily && new Set(r.questions.map(q => q.difficulty)).size > 1 ? "mixed" : r.level),
    won: bool(won), voided: bool(false), xp: int(xp), daily: bool(Boolean(r.daily)),
    ...(r.daily && new Set(r.questions.map(q => q.difficulty)).size > 1
      ? { mixedDaily: bool(true), correctCount: int(correct) } : {}),
    ...(friendly ? { friendly: bool(true) } : {}),
  };
  const referralWrites: object[] = [];
  if (xp > 0) {
    const player = await read(identityPath(uid));
    const data = player ? identity(player) : null;
    if (player && data?.referrerUid && data.referralState === "pending") {
      const [snapshot, inviter] = await Promise.all([settingsSnapshot(), read(identityPath(data.referrerUid))]);
      const settings = snapshot.settings;
      if (settings.enabled && inviter && !identity(inviter).suspended) {
      referralWrites.push(
        stateWrite(identityPath(uid), { ...data, referralState: "rewarded", rewardedAt: timestamp(), rewardXp: settings.xp }, { updateTime: player.updateTime }),
        guard(identityPath(data.referrerUid), inviter), settingsGuard(snapshot),
        { update: { name: name(`playerXp/${data.referrerUid}`), fields: {} }, updateMask: { fieldPaths: [] },
          updateTransforms: [
            { fieldPath: "xp", increment: int(settings.xp) },
            { fieldPath: "referrals", increment: int(1) },
            { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
          ] },
        { update: { name: name(`referralRewards/${uid}`), fields: {
          referrerUid: str(data.referrerUid), referredUid: str(uid), xp: int(settings.xp), activityId: str(id), status: str("rewarded"),
        } }, updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } },
      );
      }
    }
  }
  const transforms = [
    { fieldPath: "totalPoints", increment: int(r.score + rankingAdjustment) }, { fieldPath: "rankingPoints", increment: int(r.score + rankingAdjustment) },
    { fieldPath: "gamesPlayed", increment: int(1) }, { fieldPath: "wins", increment: int(Number(won)) },
    { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
  ];
  const denomWrite = denom
    ? { update: { name: name(denomPath), fields: { lastActivityId: str(id) } },
        updateMask: { fieldPaths: ["lastActivityId"] }, updateTransforms: transforms,
        currentDocument: { updateTime: denom.updateTime } }
    : { update: { name: name(denomPath), fields: { name: str(denomName), abbr: str(denomAbbr),
        totalPoints: int(r.score + rankingAdjustment), rankingPoints: int(r.score + rankingAdjustment), gamesPlayed: int(1), wins: int(Number(won)), lastActivityId: str(id) } },
        updateTransforms: [{ fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } };
  const retentionPath = `learningRetention/${uid}`;
  const retentionDoc = await read(retentionPath);
  const retention = recordLearning(retentionState(retentionDoc), Date.now(), correct, { ...r, won });
  const missedQuestionIds = r.answers.filter(answer => !answer.correct).map(answer => answer.questionId);
  const questionReviewPath = `questionReviewQueues/${uid}`;
  const questionReviewDoc = await read(questionReviewPath);
  let nextQuestionReview = reviewQueue(questionReviewDoc);
  for (const answer of r.answers) if (answer.correct) nextQuestionReview = recordQuestionReview(nextQuestionReview, answer.questionId, true);
  nextQuestionReview = addMissedQuestions(nextQuestionReview, missedQuestionIds);
  const reviewQueueWrite = questionReviewDoc || missedQuestionIds.length
    ? [stateWrite(questionReviewPath, nextQuestionReview, questionReviewDoc ? { updateTime: questionReviewDoc.updateTime } : { exists: false })]
    : [];
  r.activityId = id;
  r.xpAwarded = xp;
  try {
    await commit([
      stateWrite(roundPath(id), r, { updateTime: doc.updateTime }),
      stateWrite(retentionPath, retention, retentionDoc ? { updateTime: retentionDoc.updateTime } : { exists: false }),
      ...reviewQueueWrite,
      adminEventWrite(id, "completed", r),
      { update: { name: name(`activities/${id}`), fields: activity },
        updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } },
      { update: { name: name(`playerXp/${uid}`), fields: {} }, updateMask: { fieldPaths: [] },
        updateTransforms: [
          { fieldPath: "xp", increment: int(xp) },
          { fieldPath: "games", increment: int(1) },
          { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
        ] },
      ...(friendly || !attributed ? [] : [denomWrite]),
      ...duelWrites,
      ...penaltyWrites,
      ...referralWrites,
    ]);
  } catch (e) {
    if (attempt < 4 && e instanceof Error && /Activity changed/.test(e.message)) {
      await new Promise(resolve => setTimeout(resolve, 30 + randomInt(100) * (attempt + 1)));
      return finishRound(uid, id, profileValue, attempt + 1);
    }
    throw e;
  }
  return { activityId: id, xp, awarded: true };
}
