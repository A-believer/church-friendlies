export type QuestionReviewItem = { questionId: string; misses: number; dueAt: number; lastReviewedAt: number | null };
export const QUESTION_REVIEW_DAY = 86_400_000;

export function normalizeReviewQueue(value: unknown): QuestionReviewItem[] {
  if (!Array.isArray(value)) return [];
  const byId = new Map<string, QuestionReviewItem>();
  for (const row of value) {
    if (!row || typeof row !== "object") continue;
    const item = row as Partial<QuestionReviewItem>;
    if (typeof item.questionId !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(item.questionId)
      || !Number.isFinite(item.misses) || !Number.isFinite(item.dueAt)) continue;
    byId.set(item.questionId, { questionId: item.questionId, misses: Math.max(1, Math.min(1000, Math.trunc(item.misses!))),
      dueAt: Math.max(0, item.dueAt!), lastReviewedAt: Number.isFinite(item.lastReviewedAt) ? item.lastReviewedAt! : null });
  }
  return [...byId.values()].sort((a, b) => a.dueAt - b.dueAt);
}

export function addMissedQuestions(queue: QuestionReviewItem[], questionIds: string[], now = Date.now()) {
  const next = new Map(queue.map(item => [item.questionId, item]));
  for (const questionId of questionIds) {
    const old = next.get(questionId);
    next.set(questionId, { questionId, misses: old?.misses ?? 1,
      dueAt: Math.min(old?.dueAt ?? now, now), lastReviewedAt: old?.lastReviewedAt ?? null });
  }
  return [...next.values()].sort((a, b) => a.dueAt - b.dueAt);
}

export function recordQuestionReview(queue: QuestionReviewItem[], questionId: string, correct: boolean, now = Date.now()) {
  const old = queue.find(item => item.questionId === questionId);
  if (!old) return queue;
  if (correct) return queue.filter(item => item.questionId !== questionId);
  return queue.map(item => item.questionId === questionId
    ? { ...item, misses: Math.min(1000, item.misses + 1), dueAt: now + QUESTION_REVIEW_DAY, lastReviewedAt: now }
    : item).sort((a, b) => a.dueAt - b.dueAt);
}
