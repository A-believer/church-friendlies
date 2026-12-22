"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { gameRequest } from "@/lib/game-client";
import { LEVEL_INFO, QUESTIONS_PER_GAME, TIME_LIMIT, type Difficulty, type Question } from "@/lib/questions";
import type { Profile } from "@/lib/profile";
import { BATTLE_REVEAL_MS } from "@/lib/battle-timing";
import { roundXp, dailyRoundXp } from "@/lib/player-xp";
import SectionArt from "./SectionArt";
import GameMenuLink from "./GameMenuLink";

const SOLO_REVEAL_MS = 2_500;

export interface AnswerResult {
  questionId: string;
  question: Question;
  chosen: string | null;
  correct: boolean;
  points: number;
}

type View = { roundId: string; score: number; index: number; finished: boolean; awaitingNext: boolean; answers: AnswerResult[];
  question: Omit<Question, "reference"> | null; starts: number; deadline: number; serverNow: number;
  opponentAnswer?: { index: number; choice: string | null } | null };

type Props = {
  level: Difficulty; profile: Profile; matchId?: string; daily?: boolean;
  opponent?: { name: string; answered: number };
  onFinish: (results: AnswerResult[], score: number, roundId: string) => void;
  topSlot?: (score: number) => React.ReactNode;
  waitingSlot?: React.ReactNode;
};

function Clock({ deadline, offset, level, revealed }: { deadline: number; offset: number; level: Difficulty; revealed: boolean }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (revealed) return;
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [revealed]);
  const remaining = Math.max(0, deadline - (now + offset));
  const fraction = Math.min(1, remaining / (TIME_LIMIT[level] * 1000));
  return <div className="flex items-center gap-2">
    {revealed && <span>Answer revealed</span>}
    <div role="timer" aria-label={revealed ? "Answer revealed" : `${Math.ceil(remaining / 1000)} seconds remaining`}
      className={`relative grid h-14 w-14 place-items-center rounded-full ${fraction < 0.25 && !revealed ? "text-rose-600" : "text-indigo-600"}`}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeOpacity=".16" strokeWidth="3" />
        <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
          strokeDasharray="131.947" strokeDashoffset={131.947 * (1 - (revealed ? 0 : fraction))}
          style={{ transition: "stroke-dashoffset 200ms linear" }} />
      </svg>
      <span className="text-lg font-black tabular-nums">{revealed ? "✓" : Math.ceil(remaining / 1000)}</span>
    </div>
  </div>;
}

export default function QuizRunner({ level, profile, matchId, daily, opponent, onFinish, topSlot, waitingSlot }: Props) {
  const [view, setView] = useState<View | null>(null);
  const [reveal, setReveal] = useState<AnswerResult | null>(null);
  const [nextView, setNextView] = useState<View | null>(null);
  const [opponentChoice, setOpponentChoice] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [offset, setOffset] = useState(0);
  const [retry, setRetry] = useState(0);
  const starting = useRef<Promise<View> | null>(null);
  const submitting = useRef(false);
  const pendingChoice = useRef<string | null>(null);
  const revealAt = useRef(0);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const finishRef = useRef(onFinish);
  const finishedId = useRef("");
  useEffect(() => { finishRef.current = onFinish; }, [onFinish]);
  const questionId = view?.question?.id;
  useEffect(() => { if (questionId) questionHeading.current?.focus(); }, [questionId]);

  function apply(v: View) {
    setOffset(v.serverNow - Date.now());
    setView(v);
  }
  useEffect(() => {
    let active = true;
    if (!starting.current) starting.current = gameRequest<View>({ action: "start", level, profile, daily, ...(matchId ? { matchId } : {}) });
    starting.current.then(v => { if (active) apply(v); }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [level, profile, matchId, daily]);

  async function submit(choice: string | null) {
    if (!view || view.finished || reveal || submitting.current) return;
    submitting.current = true;
    pendingChoice.current = choice;
    setBusy(true); setError("");
    try {
      const next = await gameRequest<View & { result: AnswerResult }>({
        action: "answer", roundId: view.roundId, index: view.index, choice,
      });
      revealAt.current = Date.now();
      setReveal(next.result);
      setNextView(next);
      setOpponentChoice(null);
      setOffset(next.serverNow - Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not submit answer.");
    } finally { submitting.current = false; setBusy(false); }
  }

  // Start the next solo clock only after the answer has been visible for a moment.
  useEffect(() => {
    if (matchId || !reveal || !nextView) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let failures = 0;
    const advance = async () => {
      try {
        const ready = nextView.finished ? nextView : await gameRequest<View>({ action: "resume", roundId: nextView.roundId });
        if (!active) return;
        setError(""); setReveal(null); setNextView(null);
        setOffset(ready.serverNow - Date.now()); setView(ready);
      } catch {
        if (!active) return;
        setError("Connection interrupted. Reconnecting…");
        timer = setTimeout(advance, Math.min(8000, 500 * 2 ** failures++));
      }
    };
    timer = setTimeout(advance, Math.max(0, revealAt.current + SOLO_REVEAL_MS - Date.now()));
    return () => { active = false; clearTimeout(timer); };
  }, [matchId, reveal, nextView]);

  // Keep the previous question mounted while the server prepares the next slot.
  const roundId = view?.roundId;
  const awaitingBattle = Boolean(matchId && reveal && nextView);
  const initialWaiting = Boolean(view && !view.question && !view.finished && !reveal);
  const nextIndex = nextView?.index;
  const opponentAnswered = opponent?.answered ?? 0;
  useEffect(() => {
    if (!roundId || (!awaitingBattle && !initialWaiting)) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let failures = 0;
    const schedule = (delay: number) => { timer = setTimeout(load, Math.max(50, delay)); };
    async function load() {
      try {
        const ready = await gameRequest<View>({ action: "resume", roundId });
        if (!active) return;
        failures = 0;
        setError("");
        setOffset(ready.serverNow - Date.now());
        if (ready.opponentAnswer?.index === (nextIndex ?? 0) - 1) setOpponentChoice(ready.opponentAnswer.choice);
        if (ready.finished && awaitingBattle) {
          scheduleFinish(ready, Math.max(0, revealAt.current + BATTLE_REVEAL_MS - Date.now()));
        } else if (ready.question) {
          setReveal(null); setNextView(null); apply(ready);
        } else {
          schedule(ready.starts - ready.serverNow + 60);
        }
      } catch {
        if (!active) return;
        setError("Connection interrupted. Reconnecting…");
        schedule(Math.min(8000, 500 * 2 ** failures++));
      }
    }
    function scheduleFinish(ready: View, delay: number) {
      timer = setTimeout(() => {
        if (!active) return;
        setReveal(null); setNextView(null); apply(ready);
      }, delay);
    }
    // Fetch immediately to discover whether both players have answered.
    if (awaitingBattle) schedule(0);
    else schedule((view?.starts ?? 0) - (Date.now() + offset) + 60);
    return () => { active = false; clearTimeout(timer); };
    // A new opponent answer can bring the next slot forward.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundId, awaitingBattle, initialWaiting, nextIndex, opponentAnswered, retry]);

  const deadline = view?.deadline;
  useEffect(() => {
    if (!deadline || !view?.question || reveal || busy || error) return;
    const timer = setTimeout(() => void submit(null), Math.max(0, deadline - (Date.now() + offset) + 50));
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline, questionId, reveal, busy, error, offset]);

  useEffect(() => {
    if (view?.finished && finishedId.current !== view.roundId) {
      finishedId.current = view.roundId;
      finishRef.current(view.answers, view.score, view.roundId);
    }
  }, [view]);

  if (!view && !error && waitingSlot) return <><GameMenuLink playing />{waitingSlot}<p role="status" className="text-center text-sm">Preparing your questions…</p></>;
  if (!view) return <div role="status" className="quiz-question grid gap-3 rounded-3xl p-6">
    {!error && <GameMenuLink playing />}
    {error ? <><p role="alert">{error}</p><button className="admin-button" onClick={() => {
      setError("");
      starting.current = gameRequest<View>({ action: "start", level, profile, daily, ...(matchId ? { matchId } : {}) });
      starting.current.then(apply).catch(e => setError(e.message));
    }}>Try again</button></> : "Loading secure round…"}
    {error && <GameMenuLink />}
  </div>;
  if (!view.question) return <div role="status" className="space-y-4">
    <GameMenuLink playing />
    {waitingSlot}{topSlot?.(view.score)}
    <div className="quiz-question rounded-3xl p-6 text-center">
      {error ? <><p>{error}</p><button className="admin-button" onClick={() => setRetry(v => v + 1)}>Retry</button></> : "Preparing your question…"}
    </div>
  </div>;
  const q = view.question;
  const correctSoFar = view.answers.filter(a => a.correct).length;
  const weight = LEVEL_INFO[level].weight;
  const gained = reveal?.correct
    ? daily
      ? dailyRoundXp(correctSoFar + 1, view.score + reveal.points) - dailyRoundXp(correctSoFar, view.score)
      : roundXp(weight, correctSoFar + 1) - roundXp(weight, correctSoFar)
    : 0;
  return <div className="quiz-runner flex flex-col gap-6">
    <GameMenuLink playing />
    {topSlot?.(reveal && nextView ? nextView.score : view.score)}
    <div className="flex items-center justify-between text-sm font-semibold text-slate-500">
      <span>Question {view.index + 1}/{QUESTIONS_PER_GAME}</span>
      <Clock deadline={view.deadline} offset={offset} level={daily ? q.difficulty : level} revealed={Boolean(reveal)} />
    </div>
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={q.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="flex flex-col gap-5">
        <div className="quiz-question rounded-3xl p-6 shadow-sm md:p-8">
          <div className="section-title"><SectionArt kind="quiz" />
            <span className="text-xs font-bold">{LEVEL_INFO[q.difficulty].name} · {LEVEL_INFO[q.difficulty].weight} pts</span></div>
          <h2 ref={questionHeading} tabIndex={-1} className="mt-5 text-xl font-extrabold leading-relaxed focus:outline-none md:text-2xl">{q.question}</h2>
        </div>
        <div className="grid gap-4">
          {q.options.map((opt, i) => {
            const correct = reveal?.question.options[0] === opt;
            const chosen = reveal?.chosen === opt;
            const cls = correct ? "bg-emerald-500 ring-emerald-500 text-white" : chosen ? "bg-rose-500 ring-rose-500 text-white" : "bg-white ring-slate-200 text-slate-800";
            return <motion.button key={opt} whileTap={{ scale: 0.985 }} disabled={busy || Boolean(reveal)}
              onClick={() => void submit(opt)}
              className={`flex min-h-14 items-center gap-3 rounded-2xl px-4 py-3 text-left text-base font-semibold ring-2 ${cls}`}>
              <span className="font-black">{correct ? "✓" : chosen ? "✗" : "ABCD"[i]}</span>
              <span className="flex-1">{opt}</span>
              {reveal && opponentChoice === opt && opponent && <span className="rounded-full bg-indigo-700 px-2 py-1 text-xs text-white">{opponent.name}</span>}
            </motion.button>;
          })}
        </div>
      </motion.div>
    </AnimatePresence>
    {reveal && <div role="status" className="space-y-2 text-center text-sm">
      <p>{reveal.chosen === null ? "Time up." : reveal.correct ? "Correct!" : "Not quite."} · {reveal.question.reference}</p>
      {gained > 0 && <motion.p className="font-black text-amber-600"
        initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .3 }}>
        +{gained} XP toward this round
      </motion.p>}
      {matchId ? <div className="mx-auto flex max-w-sm items-center justify-center gap-3 rounded-2xl bg-indigo-50 px-4 py-3 text-indigo-800">
        <motion.span aria-hidden className="h-4 w-4 rounded-full border-2 border-indigo-200 border-t-indigo-600"
          animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} />
        <span>{error || (opponentAnswered < (nextIndex ?? 0) ? "Waiting for your opponent" : "Preparing the next question")}</span>
      </div> :
        <p className="text-slate-500">{error || (nextView?.finished ? "Showing results shortly…" : "Next question coming up…")}</p>}
    </div>}
    {error && <div role="alert"><p>{error}</p>{!reveal &&
      <button className="admin-button" onClick={() => { setError(""); void submit(pendingChoice.current); }}>Retry submission</button>}</div>}
  </div>;
}
