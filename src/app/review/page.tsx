"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ensureSignedIn } from "@/lib/firebase";
import { gameRequest } from "@/lib/game-client";
import { readLocalQuestionReviews, mergeQuestionReviews, updateLocalQuestionReview, writeMergedQuestionReviews,
  readPendingReviewAnswers, queuePendingReviewAnswer, clearPendingReviewAnswer, type ReviewRecord } from "@/lib/question-review-client";
import QuestionLearning from "@/components/QuestionLearning";
import TopBar from "@/components/TopBar";

type QueueResponse = { items: ReviewRecord[] };

function shuffledOptions(options: string[]) {
  const result = [...options];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

export default function ReviewPage() {
  const [items, setItems] = useState<ReviewRecord[]>([]);
  const [playerUid, setPlayerUid] = useState("");
  const [seen, setSeen] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [selected, setSelected] = useState("");
  const [answeredQuestion, setAnsweredQuestion] = useState<ReviewRecord | null>(null);
  const [reload, setReload] = useState(0);
  const [now, setNow] = useState(0);
  const [showCaughtUp, setShowCaughtUp] = useState(false);

  useEffect(() => {
    let active = true;
    void ensureSignedIn().then(async user => {
      if (active) setPlayerUid(user.uid);
      const local = readLocalQuestionReviews(user.uid);
      setNow(Date.now());
      if (active) setItems(local);
      try {
        for (const pending of readPendingReviewAnswers(user.uid)) {
          await gameRequest<QueueResponse>({ action: "question-review-answer", questionId: pending.questionId, correct: pending.correct });
          clearPendingReviewAnswer(user.uid, pending.questionId);
        }
        const remote = await gameRequest<QueueResponse>({ action: "question-review-state" });
        const merged = mergeQuestionReviews(remote.items, local);
        writeMergedQuestionReviews(user.uid, merged);
        if (active) setItems(merged);
      } catch {
        if (active && !local.length) setError("Your review queue could not load. Check your connection and retry.");
      }
    }).catch(() => { if (active) setError("Sign in is unavailable. Retry to open your review queue."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const due = items.filter(item => item.dueAt <= now && !seen.includes(item.questionId));
  const current = due[0] ?? null;
  const activeQuestion = answeredQuestion ?? current;
  const options = useMemo(() => activeQuestion ? shuffledOptions(activeQuestion.question.options) : [], [activeQuestion]);

  async function answer(choice: string) {
    if (!current || busy) return;
    const correct = choice === current.question.options[0];
    const user = playerUid ? { uid: playerUid } : await ensureSignedIn();
    setAnsweredQuestion(current);
    setBusy(true); setSelected(choice); setFeedback(correct ? "Correct. This question is out of your review queue." : "Not quite. We’ll bring it back tomorrow.");
    const next = updateLocalQuestionReview(user.uid, current.questionId, correct);
    setItems(next); setSeen(old => [...old, current.questionId]);
    try {
      queuePendingReviewAnswer(user.uid, current.questionId, correct);
      const remote = await gameRequest<QueueResponse>({ action: "question-review-answer", questionId: current.questionId, correct });
      clearPendingReviewAnswer(user.uid, current.questionId);
      const latest = mergeQuestionReviews(remote.items, next);
      writeMergedQuestionReviews(user.uid, latest);
      setItems(latest);
    } catch { /* the device copy and answer remain queued for sync on the next visit */ }
    setBusy(false);
  }

  return <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
    <TopBar title="Question review" />
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <p className="text-sm font-bold uppercase tracking-wide text-indigo-700">Practice missed questions</p>
      {loading && <p role="status" className="mt-3">Loading your review queue…</p>}
      {error && <p role="alert" className="mt-3 text-rose-700">{error} <button className="font-bold underline" onClick={() => { setLoading(true); setError(""); setReload(value => value + 1); }}>Retry</button></p>}
      {!loading && !error && activeQuestion && <>
        <p className="mt-2 text-sm text-slate-500">{due.length} due now · {items.length} saved</p>
        <h2 className="mt-3 text-xl font-black">{activeQuestion.question.question}</h2>
        <div className="mt-4 grid gap-2">
          {options.map((option, index) => <button key={`${activeQuestion.questionId}-${option}`} type="button" disabled={busy || Boolean(feedback)}
            onClick={() => void answer(option)} className={`rounded-xl border p-3 text-left font-semibold text-slate-900 dark:text-slate-100 ${feedback && option === activeQuestion.question.options[0] ? "border-emerald-500 bg-emerald-50 dark:border-emerald-400 dark:bg-emerald-900 dark:text-emerald-50" : feedback && option === selected ? "border-rose-400 bg-rose-50 dark:border-rose-400 dark:bg-rose-950 dark:text-rose-50" : "border-slate-200 bg-white dark:border-slate-600 dark:bg-slate-800"}`}>
            <span className="mr-2 text-xs font-black text-slate-400">{String.fromCharCode(65 + index)}</span>{option}
          </button>)}
        </div>
        {feedback && <div className="mt-3 grid gap-2"><p role="status" className="font-bold">{feedback}</p>
          <QuestionLearning question={activeQuestion.question} compact />
          <button type="button" className="w-fit rounded-xl bg-indigo-700 px-4 py-2 font-bold text-white" onClick={() => {
            const remaining = items.some(item => item.dueAt <= now && !seen.includes(item.questionId) && item.questionId !== activeQuestion.questionId);
            setShowCaughtUp(!remaining); setFeedback(""); setSelected(""); setAnsweredQuestion(null);
          }}>Next question</button>
        </div>}
      </>}
      {!loading && !error && !current && showCaughtUp && <div className="mt-3 grid gap-2">
        {items.length ? <><h2 className="text-xl font-black">You’re caught up for now.</h2><p className="text-sm text-slate-600">Missed questions return tomorrow if they need another review.</p></>
          : <><h2 className="text-xl font-black">Your queue is clear.</h2><p className="text-sm text-slate-600">Missed questions from your next round will appear here.</p></>}
        <Link href="/" className="mt-2 w-fit rounded-xl bg-indigo-700 px-4 py-2 font-bold text-white">Back home</Link>
      </div>}
      {!loading && !error && !current && !showCaughtUp && !answeredQuestion && <p className="mt-3 text-sm text-slate-600">Questions you miss in future rounds will appear here.</p>}
    </section>
  </div>;
}
