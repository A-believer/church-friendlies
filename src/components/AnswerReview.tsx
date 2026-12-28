"use client";

import { useState, type FormEvent } from "react";
import type { AnswerResult } from "./QuizRunner";
import QuestionLearning from "./QuestionLearning";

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
                <QuestionLearning question={q} compact />
                <QuestionReportButton questionId={r.questionId} />
              </div>
              <span className="font-bold text-amber-600">+{r.points}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function QuestionReportButton({ questionId }: { questionId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("unclear");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setState("sending"); setError("");
    try {
      const response = await fetch("/api/question-report", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, reason, note }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not send report.");
      setState("sent"); setOpen(false);
    } catch (cause) {
      setState("error"); setError(cause instanceof Error ? cause.message : "Could not send report.");
    }
  }
  if (state === "sent") return <p role="status" className="mt-1 text-xs font-semibold text-emerald-700">Thanks. This question was sent for review.</p>;
  return <div className="mt-1">
    {!open ? <button type="button" className="text-xs font-semibold text-indigo-700 underline" onClick={() => setOpen(true)}>Report this question</button> :
      <form className="mt-2 grid gap-2 rounded-xl bg-slate-50 p-3" onSubmit={submit}>
        <label className="grid gap-1 text-xs font-semibold">What seems wrong?
          <select className="rounded-lg border border-slate-300 bg-white px-2 py-2" value={reason} onChange={e => setReason(e.target.value)}>
            <option value="wrong-answer">Answer may be wrong</option><option value="unclear">Wording is unclear</option>
            <option value="bad-reference">Scripture reference seems wrong</option><option value="other">Something else</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs font-semibold">Optional note
          <textarea className="rounded-lg border border-slate-300 bg-white p-2" rows={2} maxLength={500} value={note} onChange={e => setNote(e.target.value)} placeholder="Tell us what you noticed" />
        </label>
        {error && <p role="alert" className="text-xs text-rose-700">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" className="rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send report"}</button>
          <button type="button" className="rounded-lg px-3 py-2 text-xs font-bold" onClick={() => { setOpen(false); setError(""); }}>Cancel</button>
        </div>
      </form>}
  </div>;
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
