import { randomBytes } from "node:crypto";
import { firestore } from "./admin-firestore";
import { lawQuestions } from "./law-questions";
import { stories } from "./story-library";
import { LEVELS, LEVEL_INFO, TIME_LIMIT, type Difficulty } from "./questions";
import { roundXp } from "./player-xp";
import type { StoryQuestion } from "./story-mode-questions";
import type { StoryRoundView } from "./story-challenge-types";

type Round = {
  uid: string; level: Difficulty; questions: StoryQuestion[]; step: number;
  choices: number[]; deadline: number; created: number; xp: number;
};
type Document = { updateTime: string; fields: { state?: { stringValue?: string } } };
export class StoryRoundError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const name = (path: string) => `projects/${process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;
const str = (stringValue: string) => ({ stringValue });
const int = (n: number) => ({ integerValue: String(n) });
async function read(path: string): Promise<Document | null> {
  try { return await firestore(`/${path}`, {}, false, false) as Document; }
  catch (e) { if (e instanceof Error && e.message.includes("HTTP 404")) return null; throw e; }
}
async function commit(writes: object[]) {
  await firestore(":commit", { method: "POST", body: JSON.stringify({ writes }) });
}
function write(path: string, round: Round, condition: object) {
  return { update: { name: name(path), fields: { state: str(JSON.stringify(round)) } }, currentDocument: condition };
}
function view(id: string, r: Round, awarded = false): StoryRoundView {
  const q = r.questions[r.step];
  const choice = r.choices[r.step];
  const finished = r.choices.length === r.questions.length;
  return {
    id, step: r.step, deadline: r.deadline, serverNow: Date.now(),
    question: { prompt: q.prompt, options: q.options },
    ...(choice !== undefined ? { reveal: { choice, correct: q.correct, explanation: q.explanation } } : {}),
    finished, score: r.choices.filter((c, i) => c === r.questions[i].correct).length,
    xp: r.xp, awarded,
    ...(finished ? { results: r.questions.map((q, i) => ({ ...q, choice: r.choices[i] })) } : {}),
  };
}

export async function startStoryRound(uid: string, bookId: unknown, index: unknown, level: unknown) {
  const book = stories.find(b => b.id === bookId);
  if (!book || !Number.isInteger(index) || (index as number) < 0 || (index as number) >= book.chapters.length ||
      !LEVELS.includes(level as Difficulty)) throw new StoryRoundError(400, "Invalid story challenge.");
  const difficulty = level as Difficulty;
  const questions = lawQuestions(book.id, index as number, difficulty);
  const now = Date.now();
  const round: Round = { uid, level: difficulty, questions, step: 0, choices: [], created: now,
    deadline: now + TIME_LIMIT[difficulty] * 1000, xp: 0 };
  const id = randomBytes(16).toString("hex");
  await commit([write(`storyRounds/${id}`, round, { exists: false })]);
  return view(id, round);
}

export async function updateStoryRound(uid: string, id: unknown, index: unknown, choice: unknown, next: boolean): Promise<StoryRoundView> {
  if (typeof id !== "string" || !/^[a-f0-9]{32}$/.test(id) || !Number.isInteger(index) ||
      (index as number) < 0 || (index as number) > 4) throw new StoryRoundError(400, "Invalid round.");
  if (!next && choice !== null && (!Number.isInteger(choice) || (choice as number) < 0 || (choice as number) > 3))
    throw new StoryRoundError(400, "Invalid answer.");
  const path = `storyRounds/${id}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const doc = await read(path);
    if (!doc?.fields.state?.stringValue) throw new StoryRoundError(404, "Round not found.");
    const r = JSON.parse(doc.fields.state.stringValue) as Round;
    if (r.uid !== uid) throw new StoryRoundError(403, "Round unavailable.");
    if (Date.now() - r.created > 60 * 60 * 1000) throw new StoryRoundError(409, "This challenge expired. Start again.");
    const i = index as number;
    if (next) {
      if (r.step === i + 1) return view(id, r);
      if (r.step !== i || r.choices.length !== i + 1 || i >= 4) throw new StoryRoundError(409, "Round has changed.");
      r.step++; r.deadline = Date.now() + TIME_LIMIT[r.level] * 1000;
    } else {
      if (r.step !== i) throw new StoryRoundError(409, "Round has changed.");
      if (r.choices.length === i + 1) return view(id, r);
      if (r.choices.length !== i) throw new StoryRoundError(409, "Round has changed.");
      const expired = Date.now() >= r.deadline;
      if (choice === null && !expired) throw new StoryRoundError(409, "Time remains on this question.");
      r.choices.push(expired ? -1 : choice as number);
      if (r.choices.length === 5) {
        const correct = r.choices.filter((c, n) => c === r.questions[n].correct).length;
        r.xp = roundXp(LEVEL_INFO[r.level].weight, correct);
      }
    }
    const finished = !next && r.choices.length === 5;
    const writes: object[] = [write(path, r, { updateTime: doc.updateTime })];
    if (finished) writes.push({
      update: { name: name(`playerXp/${uid}`), fields: {} }, updateMask: { fieldPaths: [] },
      updateTransforms: [
        { fieldPath: "xp", increment: int(r.xp) }, { fieldPath: "games", increment: int(1) },
        { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
      ],
    });
    try { await commit(writes); return view(id, r, finished); }
    catch (e) {
      if (!(e instanceof Error) || !/Activity changed|HTTP 409|HTTP 412/.test(e.message) || attempt === 4) throw e;
    }
  }
  throw new StoryRoundError(503, "Please retry.");
}
