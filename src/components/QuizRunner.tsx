"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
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
  chosen: string | null;
  correct: boolean;
  points: number;
}

interface Props {
  questionIds: string[];
  seed: string;
  onAnswer?: (index: number, result: AnswerResult, totalScore: number, results: AnswerResult[]) => void;
  onFinish: (results: AnswerResult[], totalScore: number) => void;
  topSlot?: (score: number) => React.ReactNode;
}

const REVEAL_MS = 2200;

const DIFF_LABEL: Record<Question["difficulty"], { text: string; cls: string }> = {
  easy: { text: "Novice", cls: "bg-emerald-100 text-emerald-700" },
  medium: { text: "Disciple", cls: "bg-sky-100 text-sky-700" },
  hard: { text: "Expert", cls: "bg-fuchsia-100 text-fuchsia-700" },
  expert: { text: "Challenge", cls: "bg-amber-100 text-amber-700" },
};

export default function QuizRunner({ questionIds, seed, onAnswer, onFinish, topSlot }: Props) {
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [deadline, setDeadline] = useState<number>(() => {
    const q = QUESTIONS_BY_ID[questionIds[0]];
    return Date.now() + TIME_LIMIT[q.difficulty] * 1000;
  });
  const results = useRef<AnswerResult[]>([]);
  const total = useRef(0);
  const [score, setScore] = useState(0);

  const q = QUESTIONS_BY_ID[questionIds[index]];
  const limitSec = TIME_LIMIT[q.difficulty];
  const options = useMemo(() => shuffledOptions(q, seed), [q, seed]);
  const msLeft = Math.max(0, deadline - now);
  const secondsLeft = Math.ceil(msLeft / 1000);
  const pct = (msLeft / (limitSec * 1000)) * 100;

  const submit = useCallback(
    (choice: string | null) => {
      if (revealed) return;
      const correct = choice === q.options[0];
      const points = scoreAnswer(correct, q.difficulty);
      const r: AnswerResult = { questionId: q.id, chosen: choice, correct, points };
      results.current = [...results.current, r];
      total.current += points;
      setScore(total.current);
      setChosen(choice);
      setRevealed(true);
      onAnswer?.(index, r, total.current, results.current);
    },
    [revealed, q, index, onAnswer]
  );

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("quiz-music", { detail: true }));
    return () => { window.dispatchEvent(new CustomEvent("quiz-music", { detail: false })); };
  }, []);

  // ticking clock
  useEffect(() => {
    if (revealed) return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [revealed]);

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
      const next = QUESTIONS_BY_ID[questionIds[index + 1]];
      setIndex(index + 1);
      setChosen(null);
      setRevealed(false);
      setNow(Date.now());
      setDeadline(Date.now() + TIME_LIMIT[next.difficulty] * 1000);
    }, REVEAL_MS);
    return () => clearTimeout(t);
  }, [revealed, index, questionIds, onFinish]);


  const diff = DIFF_LABEL[q.difficulty];
  const timerColor = secondsLeft <= 5 ? "bg-rose-500" : secondsLeft <= 10 ? "bg-amber-400" : "bg-indigo-500";

  return (
    <div className="flex flex-col gap-4">
      {topSlot?.(score)}

      <div className="flex items-center justify-between text-sm font-semibold text-slate-500">
        <span>
          Question {index + 1}/{questionIds.length}
        </span>
        {!topSlot && <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">⭐ {score} pts</span>}
      </div>

      {/* timer */}
      <div className="flex items-center gap-3">
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full rounded-full transition-[width] duration-100 ease-linear ${timerColor}`}
            style={{ width: `${revealed ? 0 : pct}%` }}
          />
        </div>
        <span
          className={`w-10 text-right text-lg font-black tabular-nums ${secondsLeft <= 5 && !revealed ? "text-rose-600 animate-pulse" : "text-slate-700"}`}
        >
          {revealed ? "–" : `${secondsLeft}s`}
        </span>
      </div>

      <motion.div key={q.id} initial={reducedMotion ? false : { opacity: 0, y: 9 }}
        animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
        className="quiz-question rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${diff.cls}`}>
          {LEVEL_INFO[q.difficulty].name} · {LEVEL_INFO[q.difficulty].weight} pts
        </span>
        <h2 className="mt-3 text-xl font-bold leading-snug text-slate-800">{q.question}</h2>
      </motion.div>

      <div className="grid gap-3">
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
          </p>
        )}
      </div>
    </div>
  );
}

