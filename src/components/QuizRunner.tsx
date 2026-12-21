"use client";

import { useEffect, useRef, useState } from "react";
import { gameRequest } from "@/lib/game-client";
import { LEVEL_INFO, QUESTIONS_PER_GAME, type Difficulty, type Question } from "@/lib/questions";
import type { Profile } from "@/lib/profile";

export interface AnswerResult {
  questionId: string;
  question: Question;
  chosen: string | null;
  correct: boolean;
  points: number;
}
type PublicQuestion = Omit<Question, "reference">;
type View = { roundId: string; score: number; index: number; finished: boolean; answers: AnswerResult[];
  question: PublicQuestion | null; starts: number; deadline: number; serverNow: number };

type Props = {
  level: Difficulty; profile: Profile; matchId?: string;
  onFinish: (results: AnswerResult[], score: number, roundId: string) => void;
  topSlot?: (score: number) => React.ReactNode;
};

export default function QuizRunner({ level, profile, matchId, onFinish, topSlot }: Props) {
  const [view, setView] = useState<View | null>(null);
  const [reveal, setReveal] = useState<AnswerResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [offset, setOffset] = useState(0);
  const starting = useRef<Promise<View> | null>(null);
  const submitting = useRef(false);
  const pendingChoice = useRef<string | null>(null);
  const finishRef = useRef(onFinish);
  useEffect(() => { finishRef.current = onFinish; }, [onFinish]);

  function apply(v: View) {
    setOffset(v.serverNow - Date.now());
    setNow(Date.now());
    setView(v);
  }
  useEffect(() => {
    let active = true;
    if (!starting.current) starting.current = gameRequest<View>({ action: "start", level, profile, ...(matchId ? { matchId } : {}) });
    starting.current.then(v => { if (active) apply(v); }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [level, profile, matchId]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(timer);
  }, []);

  async function submit(choice: string | null) {
    if (!view || view.finished || reveal || submitting.current) return;
    submitting.current = true;
    pendingChoice.current = choice;
    setBusy(true); setError("");
    try {
      const next = await gameRequest<View & { result: AnswerResult }>({
        action: "answer", roundId: view.roundId, index: view.index, choice,
      });
      setReveal(next.result);
      setOffset(next.serverNow - Date.now());
      // Keep the displayed question until the reveal has finished.
      setTimeout(() => {
        setReveal(null);
        setNow(Date.now());
        setView(next);
        submitting.current = false;
        setBusy(false);
      }, matchId ? 1500 : 1500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not submit answer.");
      submitting.current = false; setBusy(false);
    }
  }
  const serverNow = now + offset;
  useEffect(() => {
    if (view && !view.finished && !reveal && !error && !busy && serverNow > view.deadline) {
      const timer = setTimeout(() => void submit(null), 0);
      return () => clearTimeout(timer);
    }
    // The clock drives timeouts. The submit handler uses the current view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, view, reveal, error, busy]);

  useEffect(() => {
    if (view?.finished) finishRef.current(view.answers, view.score, view.roundId);
  }, [view]);

  useEffect(() => {
    if (!view || view.finished || view.question || error) return;
    let active = true;
    const timer = setTimeout(() => {
      gameRequest<View>({ action: "resume", roundId: view.roundId })
      .then(v => { if (active) apply(v); })
        .catch(e => { if (active) setError(e.message); });
    }, Math.max(50, view.starts - (Date.now() + offset) + 50));
    return () => { active = false; clearTimeout(timer); };
  }, [view, error, offset]);

  if (!view) return <div role="status" className="quiz-question rounded-3xl p-6">
    {error ? <><p role="alert">{error}</p><button className="admin-button" onClick={() => {
      starting.current = gameRequest<View>({ action: "start", level, profile, ...(matchId ? { matchId } : {}) });
      setError("");
      starting.current.then(apply).catch(e => setError(e.message));
    }}>Try again</button></> : "Loading secure round…"}
  </div>;
  if (!view.question) return <div role="status">
    {error ? <><p role="alert">{error}</p><button className="admin-button" onClick={() => setError("")}>Retry</button></> : "Waiting for the next question…"}
  </div>;
  const q = view.question;
  const seconds = Math.max(0, Math.ceil((view.deadline - serverNow) / 1000));
  return <div className="quiz-runner flex flex-col gap-6">
    {topSlot?.(view.score)}
    <div className="flex items-center justify-between text-sm font-semibold text-slate-500">
      <span>Question {view.index + 1}/{QUESTIONS_PER_GAME}</span>
      <span role="timer">{reveal ? "Answer revealed" : `${seconds} sec`}</span>
    </div>
    <div className="quiz-question rounded-3xl p-6 shadow-sm md:p-8">
      <span className="text-xs font-bold">{LEVEL_INFO[q.difficulty].name} · {LEVEL_INFO[q.difficulty].weight} pts</span>
      <h2 className="mt-5 text-xl font-extrabold leading-relaxed md:text-2xl">{q.question}</h2>
    </div>
    <div className="grid gap-4">
      {q.options.map((opt, i) => {
        const correct = reveal?.question.options[0] === opt;
        const chosen = reveal?.chosen === opt;
        const cls = correct ? "bg-emerald-500 ring-emerald-500 text-white" : chosen ? "bg-rose-500 ring-rose-500 text-white" : "bg-white ring-slate-200 text-slate-800";
        return <button key={opt} disabled={busy || Boolean(reveal) || serverNow < view.starts}
          onClick={() => void submit(opt)}
          className={`flex min-h-14 items-center gap-3 rounded-2xl px-4 py-3 text-left text-base font-semibold ring-2 transition ${cls}`}>
          <span className="font-black">{correct ? "✓" : chosen ? "✗" : "ABCD"[i]}</span>{opt}
        </button>;
      })}
    </div>
    {reveal && <p role="status" className="text-center text-sm">{reveal.chosen === null ? "Time up." : reveal.correct ? "Correct!" : "Not quite."} · {reveal.question.reference}</p>}
    {error && <div role="alert"><p>{error}</p><button className="admin-button" onClick={() => { setError(""); void submit(pendingChoice.current); }}>Retry submission</button></div>}
  </div>;
}
