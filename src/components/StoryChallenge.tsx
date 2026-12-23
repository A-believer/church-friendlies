"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ensureSignedIn } from "@/lib/firebase";
import { LEVEL_INFO, type Difficulty } from "@/lib/questions";
import type { StoryRoundView } from "@/lib/story-challenge-types";
import { Clock } from "./QuizRunner";
import { QuizQuestionCard, QuizOption } from "./QuizVisuals";

async function requestRound(body: object): Promise<StoryRoundView> {
  const user = await ensureSignedIn();
  const res = await fetch("/api/story-challenge", {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(12000),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not connect to the challenge.");
  return data as StoryRoundView;
}

export default function StoryChallenge({ bookId, index, level, onComplete, onRetry }: {
  bookId: string; index: number; level: Difficulty;
  onComplete: (score: number, xp: number) => void; onRetry: () => void;
}) {
  const [view, setView] = useState<StoryRoundView | null>(null);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const starting = useRef<Promise<StoryRoundView> | null>(null);
  const sending = useRef(false);
  const pending = useRef<{ action: "answer" | "next"; choice: number | null } | null>(null);
  const reduced = useReducedMotion();
  const apply = useCallback((v: StoryRoundView) => {
    setOffset(v.serverNow - Date.now()); setView(v);
    if (v.awarded && v.xp > 0) window.dispatchEvent(new CustomEvent("player-xp-earned", { detail: v.xp }));
  }, []);
  const begin = useCallback(() => {
    if (!starting.current) starting.current = requestRound({ action: "start", bookId, index, level });
    return starting.current;
  }, [bookId, index, level]);
  useEffect(() => {
    let active = true;
    begin().then(v => { if (active) apply(v); }).catch(() => {
      if (active) setError("Could not start the challenge. Check your connection and retry.");
    });
    return () => { active = false; };
  }, [begin, apply]);

  const send = useCallback(async (action: "answer" | "next", choice: number | null = null) => {
    if (!view || sending.current) return;
    sending.current = true; setBusy(true); setError("");
    try {
      const next = await requestRound({ action, id: view.id, index: view.step, choice });
      pending.current = null;
      apply(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Connection interrupted.");
      pending.current = { action, choice };
    } finally { sending.current = false; setBusy(false); }
  }, [view, apply]);
  function retry() {
    if (pending.current) { void send(pending.current.action, pending.current.choice); return; }
    starting.current = null; setError("");
    begin().then(apply).catch(() => setError("Could not start the challenge. Please retry."));
  }
  useEffect(() => {
    if (!view || view.reveal || busy || error) return;
    const timer = setTimeout(() => void send("answer", null), Math.max(0, view.deadline - (Date.now() + offset) + 250));
    return () => clearTimeout(timer);
  }, [view, offset, busy, error, send]);
  useEffect(() => {
    if (!view?.reveal || busy || error) return;
    const timer = setTimeout(() => {
      if (view.finished) setReviewing(true);
      else void send("next");
    }, 2500);
    return () => clearTimeout(timer);
  }, [view, busy, error, send]);
  if (error) return <section className="story-overview"><p role="alert">{error}</p>
    <button className="story-primary" onClick={retry}>Retry</button>
    <button className="story-quiet" onClick={onRetry}>Return to story</button></section>;
  if (!view) return <p role="status">Preparing your challenge…</p>;
  if (reviewing && view.results) return <section className="story-overview">
    <h2>Answer review</h2><p>{view.score}/5 correct · +{view.xp} XP</p>
    {view.results.map((item,i) => <article className="story-lesson-panel" key={i}>
      <strong>{i+1}. {item.prompt}</strong>
      <span>Your answer · {item.choice < 0 ? "Time expired" : item.options[item.choice]}</span>
      <span>Correct answer · {item.options[item.correct]}</span><p>{item.explanation}</p>
    </article>)}
    {view.score >= 4 ? <button className="story-primary" onClick={() => onComplete(view.score, view.xp)}>Finish story →</button> :
      <button className="story-primary" onClick={onRetry}>Try another challenge</button>}
  </section>;
  const reveal = view.reveal;
  return <div className="quiz-runner flex flex-col gap-6">
    <div className="flex items-center justify-between text-sm font-semibold text-slate-500">
      <span>Question {view.step+1}/5</span><Clock deadline={view.deadline} offset={offset} level={level} revealed={Boolean(reveal)}/>
    </div>
    <AnimatePresence mode="wait" initial={false}><motion.div key={view.step} initial={reduced ? false : {opacity:0,y:8}}
      animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.16}} className="flex flex-col gap-5">
      <QuizQuestionCard level={level}>{view.question.prompt}</QuizQuestionCard>
      <div className="grid gap-4">{view.question.options.map((opt,i) => {
        const correct = Boolean(reveal && i === reveal.correct);
        const wrong = Boolean(reveal && i === reveal.choice && !correct);
        return <QuizOption key={i} index={i} state={correct ? "correct" : wrong ? "wrong" : "default"}
          disabled={busy || Boolean(reveal)} onClick={() => void send("answer", i)}>{opt}</QuizOption>;
      })}</div>
    </motion.div></AnimatePresence>
    {reveal && <p role="status" className="text-center text-sm">{reveal.choice < 0 ? "Time up." :
      reveal.choice === reveal.correct ? "Correct!" : "Not quite."} · Next question coming up…</p>}
    {!reveal && <p className="story-footnote">Correct answers earn XP at the {LEVEL_INFO[level].name} difficulty rate.</p>}
  </div>;
}
