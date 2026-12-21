import { createHash, randomBytes, randomInt } from "node:crypto";
import { firestore } from "./admin-firestore";
import { gameQuestions } from "./question-store";
import { selectQuestions } from "./question-bank";
import { LEVELS, TIME_LIMIT, LEVEL_INFO, QUESTIONS_PER_GAME, type Difficulty, type Question } from "./questions";
import { BATTLE_REVEAL_MS, BATTLE_START_DELAY_MS } from "./battle-timing";
import { roundXp } from "./player-xp";

// All documents in gameRounds and battleQuestionSets are server-only.
type Fields = Record<string, { stringValue?: string; integerValue?: string; booleanValue?: boolean; timestampValue?: string; arrayValue?: { values?: { stringValue?: string }[] }; mapValue?: { fields: Fields } }>;
type Doc = { name: string; fields: Fields; updateTime: string };
type Result = { questionId: string; question: Question; chosen: string | null; correct: boolean; points: number; answeredAt?: number };
type GameProfile = { denomKey: string; denomName: string; denomAbbr: string; country: string };
type Round = { uid: string; profile: GameProfile; level: Difficulty; mode: "solo" | "battle"; daily?: boolean; matchId?: string; opponentUid?: string; battleStart?: number; questions: Question[]; answers: Result[]; index: number; score: number; starts: number; deadline: number; finished: boolean; awaitingNext?: boolean; activityId?: string; xpAwarded?: number };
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
function stateWrite(path: string, value: unknown, precondition: object) {
  return { update: { name: name(path), fields: { state: str(JSON.stringify(value)) } }, currentDocument: precondition };
}
function shuffled<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) { const j = randomInt(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
async function select(level: Difficulty) {
  const bank = await gameQuestions();
  const chosen = selectQuestions(bank.filter(q => !("deleted" in q && q.deleted)), level);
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
function validateProfile(profile: unknown): GameProfile {
  if (!profile || typeof profile !== "object") throw new GameError(400, "Invalid profile.");
  const p = profile as Record<string, unknown>;
  const clean = (v: unknown, max: number): v is string => typeof v === "string" && v.trim() === v && v.length > 0 && v.length <= max;
  if (typeof p.denomKey !== "string" || !/^[a-zA-Z0-9_-]{1,60}$/.test(p.denomKey)
    || !clean(p.denomName, 60) || !clean(p.denomAbbr, 60) || !clean(p.country, 80)) {
    throw new GameError(400, "Invalid profile.");
  }
  return { denomKey: p.denomKey, denomName: p.denomName, denomAbbr: p.denomAbbr, country: p.country };
}
export async function startRound(uid: string, level: unknown, matchId?: unknown, profile?: unknown, daily = false) {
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
    id = digest(`daily:${day}:${uid}`).slice(0, 20);
    const existing = await read(roundPath(id));
    if (existing) return view(id, state(existing));
    const setPath = `dailyQuestionSets/${day}`;
    let set = await read(setPath);
    if (!set) {
      const selected = await select("easy");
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
    if (match.fields.info?.mapValue?.fields?.[uid]?.mapValue?.fields?.denomKey?.stringValue !== gameProfile.denomKey) {
      throw new GameError(403, "Your church does not match this battle.");
    }
    difficulty = match.fields.level?.stringValue as Difficulty;
    if (!LEVELS.includes(difficulty)) throw new GameError(400, "Invalid match level.");
    id = battleId(matchId, uid);
    const existing = await read(roundPath(id));
    if (existing) return view(id, state(existing));
    const created = Date.parse(match.fields.createdAt?.timestampValue ?? "");
    if (!Number.isFinite(created) || Date.now() - created > 120_000) throw new GameError(409, "Match expired.");
    battleStart = created + BATTLE_START_DELAY_MS;
    const setPath = `battleQuestionSets/${matchId}`;
    let set = await read(setPath);
    if (!set) {
      const selected = await select(difficulty);
      try { await commit([stateWrite(setPath, selected, { exists: false })]); }
      catch (e) { if (!(await read(setPath))) throw e; }
      set = await read(setPath);
    }
    if (!set) throw new GameError(503, "Match unavailable.");
    questions = JSON.parse(set.fields.state.stringValue!) as Question[];
  } else {
    questions = await select(difficulty);
  }
  const now = Date.now();
  const starts = battleStart ?? now;
  const r: Round = { uid, profile: gameProfile, level: difficulty, mode: matchId ? "battle" : "solo",
    ...(daily ? { daily: true } : {}),
    ...(matchId ? { matchId: matchId as string, battleStart, opponentUid } : {}), questions, answers: [], index: 0, score: 0, starts,
    deadline: starts + TIME_LIMIT[difficulty] * 1000, finished: false };
  // Serialize starts per account to limit rapid question harvesting.
  const throttlePath = `gameStartLimits/${digest(uid)}`;
  const throttle = await read(throttlePath);
  const last = Number(throttle?.fields.at?.integerValue ?? 0);
  if (now - last < 3000) throw new GameError(429, "Please wait before starting another game.");
  try {
    await commit([
      stateWrite(roundPath(id), r, { exists: false }),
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
  const points = correct ? LEVEL_INFO[r.level].weight : 0;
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
    r.deadline = r.starts + TIME_LIMIT[r.level] * 1000;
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

export async function finishRound(uid: string, id: unknown, attempt = 0): Promise<{ activityId: string; xp: number; awarded: boolean }> {
  if (!validId(id)) throw new GameError(400, "Invalid game.");
  const doc = await read(roundPath(id));
  if (!doc) throw new GameError(404, "Round not found.");
  const r = state(doc);
  if (r.uid !== uid) throw new GameError(403, "Round unavailable.");
  const p = validateProfile(r.profile);
  if (!r.finished) throw new GameError(409, "Round is incomplete.");
  const correct = r.answers.filter(a => a.correct).length;
  const xp = roundXp(LEVEL_INFO[r.level].weight, correct, r.daily);
  if (r.activityId) return { activityId: r.activityId, xp: r.xpAwarded ?? 0, awarded: false };
  let won = false;
  if (r.matchId) {
    const match = await read(`matches/${r.matchId}`);
    const players = match?.fields.players?.arrayValue?.values?.map(v => v.stringValue) ?? [];
    const other = players.find(v => v && v !== uid);
    if (!other) throw new GameError(409, "Opponent unavailable.");
    const opponent = await read(roundPath(battleId(r.matchId, other)));
    if (!opponent || !state(opponent).finished) throw new GameError(409, "Opponent has not finished.");
    won = r.score > state(opponent).score;
  }
  const denomPath = `denominations/${p.denomKey}`;
  const denom = await read(denomPath);
  const denomName = denom?.fields.name?.stringValue ?? p.denomName;
  const denomAbbr = denom?.fields.abbr?.stringValue ?? p.denomAbbr;
  const activity = {
    uid: str(uid), denomKey: str(p.denomKey), denomName: str(denomName), denomAbbr: str(denomAbbr),
    country: str(p.country), mode: str(r.mode), points: int(r.score), scoringVersion: int(5),
    level: str(r.level), won: bool(won), voided: bool(false), xp: int(xp), daily: bool(Boolean(r.daily)),
  };
  const transforms = [
    { fieldPath: "totalPoints", increment: int(r.score) }, { fieldPath: "rankingPoints", increment: int(r.score) },
    { fieldPath: "gamesPlayed", increment: int(1) }, { fieldPath: "wins", increment: int(Number(won)) },
    { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
  ];
  const denomWrite = denom
    ? { update: { name: name(denomPath), fields: { lastActivityId: str(id) } },
        updateMask: { fieldPaths: ["lastActivityId"] }, updateTransforms: transforms,
        currentDocument: { updateTime: denom.updateTime } }
    : { update: { name: name(denomPath), fields: { name: str(denomName), abbr: str(denomAbbr),
        totalPoints: int(r.score), rankingPoints: int(r.score), gamesPlayed: int(1), wins: int(Number(won)), lastActivityId: str(id) } },
        updateTransforms: [{ fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } };
  r.activityId = id;
  r.xpAwarded = xp;
  try {
    await commit([
      stateWrite(roundPath(id), r, { updateTime: doc.updateTime }),
      { update: { name: name(`activities/${id}`), fields: activity },
        updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } },
      { update: { name: name(`playerXp/${uid}`), fields: {} }, updateMask: { fieldPaths: [] },
        updateTransforms: [
          { fieldPath: "xp", increment: int(xp) },
          { fieldPath: "games", increment: int(1) },
          { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
        ] },
      denomWrite,
    ]);
  } catch (e) {
    if (attempt < 4 && e instanceof Error && /Activity changed/.test(e.message)) {
      await new Promise(resolve => setTimeout(resolve, 30 + randomInt(100) * (attempt + 1)));
      return finishRound(uid, id, attempt + 1);
    }
    throw e;
  }
  return { activityId: id, xp, awarded: true };
}
