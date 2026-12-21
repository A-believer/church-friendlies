"use client";

import type { AnswerResult } from "./QuizRunner";

export default function AnswerReview({ results }: { results: AnswerResult[] }) {
  return (
    <ul className="grid gap-2">
      {results.map((r, i) => {
        const q = r.question;
        return (
          <li key={r.questionId} className="rounded-2xl bg-white p-3 text-sm ring-1 ring-slate-100">
            <div className="flex items-start gap-2">
              <span className="text-base">{r.correct ? "✅" : "❌"}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-700">
                  {i + 1}. {q.question}
                </p>
                <p className="mt-0.5 text-slate-500">
                  Answer: <b className="text-emerald-600">{q.options[0]}</b>
                  {!r.correct && r.chosen && (
                    <>
                      {" "}· You: <span className="text-rose-500">{r.chosen}</span>
                    </>
                  )}
                </p>
                <p className="text-xs text-slate-400"><a className="underline" href={`https://www.biblegateway.com/passage/?search=${encodeURIComponent(q.reference)}&version=NKJV`} target="_blank" rel="noreferrer">📖 {q.reference} · NKJV</a></p>
              </div>
              <span className="font-bold text-amber-600">+{r.points}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function SaveStatus({ state, rank, church, onRetry }: { state: "idle" | "saving" | "saved" | "error" | "offline"; rank: number | null; church: string; onRetry?: () => void }) {
  if (state === "saving") return <p className="text-center text-xs text-slate-400">Saving your church’s points…</p>;
  if (state === "saved") return (
    <div role="status" className="rounded-2xl bg-white p-4 text-center ring-1 ring-slate-200">
      <p className="text-sm font-bold text-slate-600">{church} · Church ranking</p>
      <p className="text-3xl font-black text-indigo-600">{rank === null ? "Unavailable" : `#${rank.toLocaleString()}`}</p>
      <p className="text-sm text-slate-500">Keep playing to help your church rise!</p>
    </div>
  );
  if (state === "error") return <div role="alert" className="text-center text-sm text-rose-500">
    <p>Couldn’t verify or save this round.</p>
    {onRetry && <button className="underline" onClick={onRetry}>Retry saving</button>}
  </div>;
  if (state === "offline") return <p className="text-center text-xs text-amber-600">Church ranking is offline.</p>;
  return null;
}
