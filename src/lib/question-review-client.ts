import type { Question } from "./questions";
import { addMissedQuestions, normalizeReviewQueue, recordQuestionReview, type QuestionReviewItem } from "./question-review-state";

export type ReviewRecord = QuestionReviewItem & { question: Question; synced?: boolean };
export type PendingReviewAnswer = { questionId: string; correct: boolean };
const key = (uid: string) => `churchfriendlies.question-review.v1.${uid}`;
const pendingKey = (uid: string) => `${key(uid)}.pending`;

export function readLocalQuestionReviews(uid: string): ReviewRecord[] {
  try {
    const value = JSON.parse(localStorage.getItem(key(uid)) ?? "[]") as unknown;
    if (!Array.isArray(value)) return [];
    const queue = normalizeReviewQueue(value);
    const questions = new Map(value.filter((row): row is { questionId: string; question: Question } =>
      Boolean(row && typeof row === "object" && typeof row.questionId === "string" && row.question?.id === row.questionId))
      .map(row => [row.questionId, row.question]));
    return queue.flatMap(item => {
      const question = questions.get(item.questionId);
      const raw = value.find(row => row.questionId === item.questionId) as { synced?: boolean } | undefined;
      return question ? [{ ...item, question, synced: raw?.synced === true }] : [];
    });
  } catch { return []; }
}

function writeLocal(uid: string, items: ReviewRecord[]) {
  try { localStorage.setItem(key(uid), JSON.stringify(items)); } catch {}
  if (typeof window !== "undefined") window.dispatchEvent(new Event("question-review-change"));
}

export function addLocalQuestionMisses(uid: string, questions: Question[]) {
  const old = readLocalQuestionReviews(uid);
  const updated = addMissedQuestions(old, questions.map(question => question.id));
  const snapshots = new Map([...old, ...questions.map(question => ({ questionId: question.id, question }))]
    .map(row => [row.questionId, row.question]));
  const missedIds = new Set(questions.map(question => question.id));
  const previousSync = new Map(old.map(item => [item.questionId, item.synced]));
  const result = updated.flatMap(item => {
    const question = snapshots.get(item.questionId);
    return question ? [{ ...item, question, synced: missedIds.has(item.questionId) ? false : previousSync.get(item.questionId) === true }] : [];
  });
  writeLocal(uid, result);
  return result;
}

export function mergeQuestionReviews(remote: ReviewRecord[], local: ReviewRecord[]) {
  const merged = new Map<string, ReviewRecord>(remote.map(item => [item.questionId, { ...item, synced: true }]));
  for (const item of local) if (!item.synced && !merged.has(item.questionId)) merged.set(item.questionId, item);
  return [...merged.values()].sort((a, b) => a.dueAt - b.dueAt);
}

export function updateLocalQuestionReview(uid: string, questionId: string, correct: boolean) {
  const old = readLocalQuestionReviews(uid);
  const updated = recordQuestionReview(old, questionId, correct).flatMap(item => {
    const previous = old.find(candidate => candidate.questionId === item.questionId);
    return previous ? [{ ...item, question: previous.question }] : [];
  });
  writeLocal(uid, updated);
  return updated;
}

export function writeMergedQuestionReviews(uid: string, items: ReviewRecord[]) { writeLocal(uid, items); }

export function readPendingReviewAnswers(uid: string): PendingReviewAnswer[] {
  try {
    const value = JSON.parse(localStorage.getItem(pendingKey(uid)) ?? "[]") as unknown;
    return Array.isArray(value) ? value.filter((item): item is PendingReviewAnswer =>
      Boolean(item && typeof item.questionId === "string" && typeof item.correct === "boolean")) : [];
  } catch { return []; }
}

export function queuePendingReviewAnswer(uid: string, questionId: string, correct: boolean) {
  const pending = readPendingReviewAnswers(uid).filter(item => item.questionId !== questionId);
  pending.push({ questionId, correct });
  try { localStorage.setItem(pendingKey(uid), JSON.stringify(pending)); } catch {}
}

export function clearPendingReviewAnswer(uid: string, questionId: string) {
  try { localStorage.setItem(pendingKey(uid), JSON.stringify(readPendingReviewAnswers(uid).filter(item => item.questionId !== questionId))); } catch {}
}
