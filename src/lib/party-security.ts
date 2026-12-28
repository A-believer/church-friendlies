import { randomInt } from "node:crypto";
import { firestore } from "./admin-firestore";
import { gameQuestions } from "./question-store";
import { selectQuestions, type ManagedQuestion } from "./question-bank";
import { LEVELS, LEVEL_INFO, QUESTIONS_PER_GAME, TIME_LIMIT, type Difficulty, type Question } from "./questions";
import { DIFFICULTY_UNLOCK } from "./game-unlocks";
import { xpProgress } from "./player-xp";

export class PartyError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
type Player = { uid: string; name: string; joinedAt: number; lastSeen: number };
type StoredAnswer = { choice: string | null; correct: boolean; points: number; answeredAt: number };
type PartyRecord = { playedAt: number; mode: "quickfire" | "team-rally" | "crown"; players: Array<{ uid: string; name: string; score: number; correct: number; team: number }> };
type Party = { code: string; hostUid: string; mode: "quickfire" | "team-rally" | "crown"; level: Difficulty; status: "lobby" | "playing" | "results"; players: Player[]; questions: Question[]; displayOptions: string[][]; questionIndex: number; startsAt: number; deadline: number; pausedAt: number | null; pausedRemaining: number; answers: Record<string, StoredAnswer>; scoreByPlayer: Record<string, number>; correctByPlayer: Record<string, number>; history: PartyRecord[]; roundNumber?: number; createdAt: number; updatedAt: number };
type Doc = { name: string; fields?: { state?: { stringValue?: string } }; updateTime: string };
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const PARTY_RETENTION_MS = 30 * 24 * 60 * 60_000;
const validCode = (v: unknown): v is string => typeof v === "string" && /^[A-HJ-NP-Z2-9]{6}$/.test(v);
const validUid = (v: string) => /^[A-Za-z0-9_-]{1,128}$/.test(v);
const nameOf = (v: unknown) => typeof v === "string" ? v.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 24) : "";
const parse = (doc: Doc): Party => JSON.parse(doc.fields?.state?.stringValue ?? "null") as Party;
const read = async (code: string) => {
  try { return await firestore(`/parties/${code}`) as Doc; }
  catch (error) { if (error instanceof Error && error.message.includes("HTTP 404")) return null; throw error; }
};
async function write(doc: Doc | null, party: Party) {
  const fields = { state: { stringValue: JSON.stringify(party) }, expireAt: { timestampValue: new Date(party.updatedAt + PARTY_RETENTION_MS).toISOString() } };
  const path = doc ? `/parties/${party.code}?currentDocument.updateTime=${encodeURIComponent(doc.updateTime)}` : `/parties?documentId=${party.code}`;
  return firestore(path, { method: doc ? "PATCH" : "POST", body: JSON.stringify({ fields }) });
}
async function change<T>(code: string, update: (party: Party) => T | Promise<T>, retries = 6): Promise<T> {
  for (let attempt = 0; attempt < retries; attempt++) {
    const doc = await read(code);
    if (!doc) throw new PartyError(404, "Party room not found. Check the code and try again.");
    const party = parse(doc);
    if (Date.now() > party.updatedAt + PARTY_RETENTION_MS) {
      await firestore(`/parties/${code}`, { method: "DELETE" });
      throw new PartyError(410, "This party room has expired. Create a new room.");
    }
    const result = await update(party);
    try { await write(doc, party); return result; }
    catch (error) { if (!(error instanceof Error) || !/Activity changed/.test(error.message)) throw error; }
  }
  throw new PartyError(409, "The party changed while saving. Please try again.");
}
export async function getPartyState(uid: string, codeInput: unknown) {
  if (!validUid(uid)) throw new PartyError(401, "Sign in to continue.");
  const code = typeof codeInput === "string" ? codeInput.toUpperCase() : "";
  if (!validCode(code)) throw new PartyError(400, "Invalid party code.");
  const doc = await read(code);
  if (!doc) throw new PartyError(404, "Party room not found. Check the code and try again.");
  const party = parse(doc);
  if (Date.now() > party.updatedAt + PARTY_RETENTION_MS) {
    await firestore(`/parties/${code}`, { method: "DELETE" });
    throw new PartyError(410, "This party room has expired. Create a new room.");
  }
  return safeState(party, uid);
}
function requireMember(party: Party, uid: string) {
  if (!party.players.some(player => player.uid === uid)) throw new PartyError(403, "Join this party before opening its game.");
}
function member(party: Party, uid: string, playerName?: string) {
  const found = party.players.find(player => player.uid === uid);
  if (found) { found.lastSeen = Date.now(); if (playerName) found.name = playerName; return found; }
  if (party.status === "playing") throw new PartyError(409, "This party round is in progress. Join after the round ends.");
  if (party.players.length >= 9) throw new PartyError(409, "This party is full (nine players maximum).");
  if (!playerName) throw new PartyError(400, "Enter a name to join this party.");
  const next = { uid, name: playerName, joinedAt: Date.now(), lastSeen: Date.now() };
  party.players.push(next); return next;
}
function safeState(party: Party, uid: string) {
  requireMember(party, uid);
  const q = party.questions[party.questionIndex];
  const answers = party.answers;
  const revealed = party.status !== "playing" || Object.keys(answers).length === party.players.length || (party.pausedAt === null && Date.now() >= party.deadline);
  const current = party.status === "playing" && q ? {
    index: party.questionIndex, total: QUESTIONS_PER_GAME, question: q.question,
    options: party.displayOptions[party.questionIndex], deadline: party.pausedAt === null ? party.deadline : party.pausedAt + party.pausedRemaining,
    startsAt: party.startsAt, paused: party.pausedAt !== null,
    remaining: party.pausedAt === null ? Math.max(0, party.deadline - Date.now()) : party.pausedRemaining,
    reference: revealed ? q.reference : "", correctAnswer: revealed ? q.options[0] : null,
    revealed, answered: Boolean(answers[uid]), answer: answers[uid] ? { submitted: true,
      choice: answers[uid].choice, correct: revealed ? answers[uid].correct : null,
      points: revealed ? answers[uid].points : 0 } : null,
  } : null;
  return { code: party.code, host: party.hostUid === uid, hostUid: party.hostUid, mode: party.mode, level: party.level,
    status: party.status, players: party.players.map((p, index) => ({ uid: p.uid, name: p.name, team: index % 2, online: Date.now() - p.lastSeen <= 24_000,
      score: total(party, p.uid) - (!revealed && answers[p.uid] ? answers[p.uid].points : 0),
      correct: correct(party, p.uid) - (!revealed && answers[p.uid]?.correct ? 1 : 0), answered: Boolean(answers[p.uid]) })),
    question: current, questionIndex: party.questionIndex, questionTotal: QUESTIONS_PER_GAME, roundNumber: party.roundNumber ?? party.history.length,
    answeredCount: Object.keys(answers).length, history: party.history, serverNow: Date.now() };
}
function total(p: Party, uid: string) { return p.scoreByPlayer?.[uid] ?? 0; }
function correct(p: Party, uid: string) { return p.correctByPlayer?.[uid] ?? 0; }

export async function createParty(uid: string, nameInput: unknown, modeInput: unknown, levelInput: unknown) {
  if (!validUid(uid)) throw new PartyError(401, "Sign in to create a party.");
  const playerName = nameOf(nameInput);
  if (!playerName) throw new PartyError(400, "Enter your name before creating the party.");
  if (modeInput !== "quickfire" && modeInput !== "team-rally" && modeInput !== "crown") throw new PartyError(400, "Choose a party game.");
  if (!LEVELS.includes(levelInput as Difficulty)) throw new PartyError(400, "Choose a question level.");
  for (let attempt = 0; attempt < 5; attempt++) {
    let code = ""; for (let i = 0; i < 6; i++) code += CODE_CHARS[randomInt(CODE_CHARS.length)];
    const now = Date.now();
    const party: Party = { code, hostUid: uid, mode: modeInput, level: levelInput as Difficulty, status: "lobby",
      players: [{ uid, name: playerName, joinedAt: now, lastSeen: now }], questions: [], displayOptions: [], questionIndex: 0,
      startsAt: 0, deadline: 0, pausedAt: null, pausedRemaining: 0, answers: {}, scoreByPlayer: {}, correctByPlayer: {}, history: [], roundNumber: 0, createdAt: now, updatedAt: now };
    try { await write(null, party); return safeState(party, uid); }
    catch (error) { if (!(error instanceof Error) || !/HTTP 409|HTTP 400|Activity changed/.test(error.message)) throw error; }
  }
  throw new PartyError(503, "Could not create a room. Please try again.");
}

export async function joinParty(uid: string, codeInput: unknown, nameInput: unknown) {
  if (!validUid(uid)) throw new PartyError(401, "Sign in to join a party.");
  const code = typeof codeInput === "string" ? codeInput.toUpperCase() : "";
  if (!validCode(code)) throw new PartyError(400, "Enter the six-character party code.");
  const playerName = nameOf(nameInput);
  if (!playerName) throw new PartyError(400, "Enter your name to join.");
  return change(code, party => { member(party, uid, playerName); party.updatedAt = Date.now(); return safeState(party, uid); });
}

export async function partyAction(uid: string, codeInput: unknown, action: unknown, payload: Record<string, unknown> = {}) {
  if (!validUid(uid)) throw new PartyError(401, "Sign in to continue.");
  const code = typeof codeInput === "string" ? codeInput.toUpperCase() : "";
  if (!validCode(code)) throw new PartyError(400, "Invalid party code.");
  return change(code, async party => {
    requireMember(party, uid);
    const now = Date.now();
    if (action === "state") return safeState(party, uid);
    if (action === "heartbeat") {
      const player = party.players.find(p => p.uid === uid)!; player.lastSeen = now;
      const host = party.players.find(p => p.uid === party.hostUid);
      if (host && host.uid !== uid && now - host.lastSeen > 24_000) {
        const nextHost = [...party.players].filter(p => now - p.lastSeen <= 24_000).sort((a, b) => b.lastSeen - a.lastSeen)[0];
        if (nextHost) party.hostUid = nextHost.uid;
      }
      party.updatedAt = now; return safeState(party, uid);
    }
    if (action === "leave") {
      if (party.status === "lobby") party.players = party.players.filter(p => p.uid !== uid);
      if (party.hostUid === uid && party.players.length) party.hostUid = party.players.find(p => p.uid !== uid)?.uid ?? party.players[0].uid;
      if (!party.players.length) party.status = "results";
      party.updatedAt = now; return { left: true };
    }
    if (action === "start") {
      if (uid !== party.hostUid) throw new PartyError(403, "Only the host can start this party.");
      if (party.status !== "lobby" || party.players.length < 3) throw new PartyError(409, "Add at least two friends before starting.");
      const requiredLevel = DIFFICULTY_UNLOCK[party.level];
      if (requiredLevel > 1) {
        const levels = await Promise.all(party.players.map(async player => {
          try {
            const doc = await firestore(`/playerXp/${player.uid}`) as { fields?: { xp?: { integerValue?: string } } };
            return { name: player.name, level: xpProgress(Number(doc.fields?.xp?.integerValue ?? 0)).level };
          } catch (error) {
            if (error instanceof Error && error.message.includes("HTTP 404")) return { name: player.name, level: 1 };
            throw error;
          }
        }));
        const locked = levels.find(player => player.level < requiredLevel);
        if (locked) throw new PartyError(403, `${locked.name} needs player level ${requiredLevel} to play ${LEVEL_INFO[party.level].name}. Choose a lower difficulty or invite them to level up first.`);
      }
      const bank = (await gameQuestions()).filter(q => !q.deleted);
      const selected = selectQuestions(bank as Question[] | ManagedQuestion[], party.level).map(q => ({ ...q, options: [q.options[0], ...shuffle(q.options.slice(1))] as Question["options"] }));
      party.questions = selected;
      party.displayOptions = selected.map(q => shuffle(q.options));
      party.questionIndex = 0; party.answers = {}; party.scoreByPlayer = {}; party.correctByPlayer = {};
      party.status = "playing"; party.pausedAt = null; party.pausedRemaining = 0; party.startsAt = now + 2500; party.deadline = party.startsAt + TIME_LIMIT[party.level] * 1000;
      party.updatedAt = now; return safeState(party, uid);
    }
    if (action === "answer") {
      if (party.status !== "playing") throw new PartyError(409, "This party round is not accepting answers.");
      if (party.pausedAt !== null) throw new PartyError(409, "The host has paused the game.");
      if (now < party.startsAt) throw new PartyError(409, "The question has not started yet.");
      if (now > party.deadline + 800) throw new PartyError(409, "Time is up for this question.");
      if (party.answers[uid]) return safeState(party, uid);
      const choice = payload.choice;
      const q = party.questions[party.questionIndex];
      if (!(choice === null || (typeof choice === "string" && party.displayOptions[party.questionIndex].includes(choice)))) throw new PartyError(400, "Invalid answer.");
      const isCorrect = choice === q.options[0];
      party.answers[uid] = { choice: choice as string | null, correct: isCorrect, points: isCorrect ? LEVEL_INFO[party.level].weight : 0, answeredAt: now };
      party.scoreByPlayer[uid] = total(party, uid) + party.answers[uid].points;
      party.correctByPlayer[uid] = correct(party, uid) + Number(isCorrect);
      party.updatedAt = now; return safeState(party, uid);
    }
    if (action === "next") {
      if (uid !== party.hostUid) throw new PartyError(403, "Only the host can move to the next question.");
      if (party.status !== "playing") throw new PartyError(409, "This party is not in a live round.");
      if (party.pausedAt !== null) throw new PartyError(409, "Resume the game before advancing.");
      const allAnswered = party.players.every(p => Boolean(party.answers[p.uid]));
      if (!allAnswered && now < party.deadline) throw new PartyError(409, "Wait for everyone to answer or let the timer finish.");
      if (party.questionIndex + 1 >= QUESTIONS_PER_GAME) { recordResult(party, now); party.status = "results"; }
      else { party.questionIndex++; party.answers = {}; party.pausedAt = null; party.pausedRemaining = 0; party.startsAt = now + 1800; party.deadline = party.startsAt + TIME_LIMIT[party.level] * 1000; }
      party.updatedAt = now; return safeState(party, uid);
    }
    if (action === "replay") {
      if (uid !== party.hostUid || party.status !== "results") throw new PartyError(403, "Only the host can start a rematch.");
      party.status = "lobby"; party.questions = []; party.displayOptions = []; party.questionIndex = 0; party.answers = {};
      party.pausedAt = null; party.pausedRemaining = 0; party.scoreByPlayer = {}; party.correctByPlayer = {}; party.updatedAt = now; return safeState(party, uid);
    }
    if (action === "pause") {
      if (uid !== party.hostUid || party.status !== "playing") throw new PartyError(403, "Only the host can pause this game.");
      if (party.pausedAt === null) { party.pausedRemaining = Math.max(0, party.deadline - now); party.pausedAt = now; }
      else { party.deadline = now + party.pausedRemaining; party.pausedAt = null; party.pausedRemaining = 0; party.startsAt = now; }
      party.updatedAt = now; return safeState(party, uid);
    }
    if (action === "kick") {
      if (uid !== party.hostUid || party.status !== "lobby") throw new PartyError(403, "Players can only be removed by the host before the game starts.");
      const target = payload.uid;
      if (typeof target !== "string" || target === uid || !party.players.some(p => p.uid === target)) throw new PartyError(400, "Player not found.");
      party.players = party.players.filter(p => p.uid !== target); party.updatedAt = now; return safeState(party, uid);
    }
    if (action === "end") {
      if (uid !== party.hostUid) throw new PartyError(403, "Only the host can end the party.");
      if (party.status === "playing") recordResult(party, now);
      party.status = "results"; party.updatedAt = now; return safeState(party, uid);
    }
    throw new PartyError(400, "Unknown party action.");
  });
}

function recordResult(party: Party, now: number) {
  party.roundNumber = (party.roundNumber ?? party.history.length) + 1;
  party.history.push({ playedAt: now, mode: party.mode, players: party.players.map((player, index) => ({ uid: player.uid,
    name: player.name, score: total(party, player.uid), correct: correct(party, player.uid), team: index % 2 })) });
  if (party.history.length > 200) party.history = party.history.slice(-200);
}

function shuffle<T>(items: T[]): T[] { const out = [...items]; for (let i = out.length - 1; i > 0; i--) { const j = randomInt(i + 1); [out[i], out[j]] = [out[j], out[i]]; } return out; }
