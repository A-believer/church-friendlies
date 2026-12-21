"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { BATTLE_REVEAL_MS } from "@/lib/battle-timing";
import {
  QUESTIONS_BY_ID,
  TIME_LIMIT,
  scoreAnswer,
  LEVEL_INFO,
  shuffledOptions,
  type Question,
} from "@/lib/questions";

export interface AnswerResult {
  questionId: string;
  question?: Question;
  chosen: string | null;
  correct: boolean;
  points: number;
}

interface Props {
  questionIds: string[];
  questions?: Question[];
  seed: string;
  onAnswer?: (index: number, result: AnswerResult, totalScore: number, results: AnswerResult[]) => void;
  onFinish: (results: AnswerResult[], totalScore: number) => void;
  topSlot?: (score: number) => React.ReactNode;
  /** Shared server timestamp for the first battle question. */
  syncStart?: number;
}

const REVEAL_MS = 2200;

const DIFF_LABEL: Record<Question["difficulty"], { text: string; cls: string }> = {
  easy: { text: "Novice", cls: "bg-emerald-100 text-emerald-700" },
  medium: { text: "Disciple", cls: "bg-sky-100 text-sky-700" },
  hard: { text: "Expert", cls: "bg-fuchsia-100 text-fuchsia-700" },
  expert: { text: "Challenge", cls: "bg-amber-100 text-amber-700" },
};

export default function QuizRunner({ questionIds, questions, seed, onAnswer, onFinish, topSlot, syncStart }: Props) {
  const questionMap = useMemo(() => Object.fromEntries((questions ?? []).map(q => [q.id, q])), [questions]);
  const getQuestion = useCallback((id: string) => questionMap[id] ?? QUESTIONS_BY_ID[id], [questionMap]);
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [revealUntil, setRevealUntil] = useState(0);
  const [deadline, setDeadline] = useState<number>(() => {
    const q = getQuestion(questionIds[0]);
    return (syncStart ?? Date.now()) + TIME_LIMIT[q.difficulty] * 1000;
  });
  const submitted = useRef(false);
  const results = useRef<AnswerResult[]>([]);
  const total = useRef(0);
  const [score, setScore] = useState(0);

  const q = getQuestion(questionIds[index]);
  const limitSec = TIME_LIMIT[q.difficulty];
  const options = useMemo(() => shuffledOptions(q, seed), [q, seed]);
  const msLeft = Math.max(0, deadline - now);
  const secondsLeft = Math.ceil(msLeft / 1000);
  const pct = (msLeft / (limitSec * 1000)) * 100;

  const submit = useCallback(
    (choice: string | null) => {
      if (submitted.current) return;
      submitted.current = true;
      if (Date.now() >= deadline) choice = null;
      const correct = choice === q.options[0];
      const points = scoreAnswer(correct, q.difficulty);
      const r: AnswerResult = { questionId: q.id, question: q, chosen: choice, correct, points };
      results.current = [...results.current, r];
      total.current += points;
      setScore(total.current);
      setChosen(choice);
      setRevealUntil(Date.now() + (syncStart === undefined ? REVEAL_MS : BATTLE_REVEAL_MS));
      setRevealed(true);
      onAnswer?.(index, r, total.current, results.current);
    },
    [deadline, q, index, onAnswer, syncStart]
  );

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("quiz-music", { detail: true }));
    return () => { window.dispatchEvent(new CustomEvent("quiz-music", { detail: false })); };
  }, []);

  // ticking clock
  useEffect(() => {
    if (revealed && syncStart === undefined) return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [revealed, syncStart]);

  // time up
  useEffect(() => {
    if (!revealed && msLeft <= 0) submit(null);
  }, [msLeft, revealed, submit]);

  // advance after reveal
  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => {
      if (index + 1 >= questionIds.length) {
        onFinish(results.current, total.current);
        return;
      }
      const next = getQuestion(questionIds[index + 1]);
      submitted.current = false;
      setIndex(index + 1);
      setChosen(null);
      setRevealed(false);
      setNow(Date.now());
      setDeadline(Date.now() + TIME_LIMIT[next.difficulty] * 1000);
    }, Math.max(0, revealUntil - Date.now()));
    return () => clearTimeout(t);
  }, [revealed, index, questionIds, onFinish, revealUntil, getQuestion]);


  const diff = DIFF_LABEL[q.difficulty];
  const timerColor = secondsLeft <= 5 ? "#e34d67" : secondsLeft <= 10 ? "#e6a126" : "#7955d9";

  return (
    <div className="quiz-runner flex flex-col gap-6">
      {topSlot?.(score)}

      <div className="flex items-center justify-between gap-4 text-sm font-semibold text-slate-500">
        <span>
          Question {index + 1}/{questionIds.length}
        </span>
        <div className="flex items-center gap-4">
          {!topSlot && <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">⭐ {score} pts</span>}
          <div className="quiz-clock" role="timer" aria-label={revealed ? "Question finished" : `${secondsLeft} seconds remaining`}
            style={{ color: revealed ? "var(--muted)" : timerColor }}>
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="27" fill="none" stroke="var(--line)" strokeWidth="5" />
              <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"
                strokeDasharray={169.65} strokeDashoffset={169.65 * (1 - (revealed ? 0 : Math.min(100, pct) / 100))}
                transform="rotate(-90 32 32)" />
            </svg>
            <span aria-hidden="true"><strong>{revealed ? "–" : secondsLeft}</strong><small>sec</small></span>
          </div>
        </div>
      </div>

      <motion.div key={q.id} initial={reducedMotion ? false : { opacity: 0, y: 9 }}
        animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
        className="quiz-question rounded-3xl p-6 shadow-sm md:p-8">
        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${diff.cls}`}>
          {LEVEL_INFO[q.difficulty].name} · {LEVEL_INFO[q.difficulty].weight} pts
        </span>
        <h2 className="mt-5 text-xl font-extrabold leading-relaxed md:text-2xl">{q.question}</h2>
      </motion.div>

      <div className="grid gap-4">
        {options.map((opt, i) => {
          const isCorrect = opt === q.options[0];
          const isChosen = opt === chosen;
          let cls = "bg-white ring-slate-200 text-slate-800 active:scale-[0.98] hover:ring-indigo-300";
          if (revealed && isCorrect) cls = "bg-emerald-500 ring-emerald-500 text-white";
          else if (revealed && isChosen) cls = "bg-rose-500 ring-rose-500 text-white";
          else if (revealed) cls = "bg-white ring-slate-200 text-slate-400";
          return (
            <motion.button
              key={opt}
              disabled={revealed}
              whileTap={reducedMotion || revealed ? undefined : { scale: 0.98 }}
              onClick={() => submit(opt)}
              className={`flex min-h-14 items-center gap-3 rounded-2xl px-4 py-3 text-left text-base font-semibold ring-2 transition ${cls}`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black ${revealed && (isCorrect || isChosen) ? "bg-white/25" : "bg-slate-100 text-slate-500"}`}
              >
                {revealed && isCorrect ? "✓" : revealed && isChosen ? "✗" : "ABCD"[i]}
              </span>
              {opt}
            </motion.button>
          );
        })}
      </div>

      <div className="min-h-12 text-center text-sm">
        {revealed && (
          <p className="animate-fade-in font-medium text-slate-600">
            {chosen === null ? "⏰ Time up! " : chosen === q.options[0] ? "🎉 Correct! " : "Not quite. "}
            <a className="text-indigo-600 underline" href={`https://www.biblegateway.com/passage/?search=${encodeURIComponent(q.reference)}&version=NKJV`} target="_blank" rel="noreferrer">📖 {q.reference} · NKJV</a>
            {syncStart !== undefined && <span className="mt-1 block text-slate-500">{index + 1 === questionIds.length ? "Round ending" : "Next question"} in {Math.max(0, Math.ceil((revealUntil - now) / 1000))}s</span>}
          </p>
        )}
      </div>
    </div>
  );
}

