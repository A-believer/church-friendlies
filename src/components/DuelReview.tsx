"use client";

import { useState } from "react";
import { gameRequest } from "@/lib/game-client";
import type { DuelReview as Review } from "@/lib/duel-history";
import { QuestionReportButton } from "@/components/AnswerReview";

export default function DuelReview({ matchId }: { matchId: string }) {
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  function load() {
    if (review || loading) return;
    setLoading(true); setError("");
    void gameRequest<Review>({ action: "friendly-review", matchId })
      .then(setReview).catch(() => setError("Couldn’t load the shared review.")).finally(() => setLoading(false));
  }
  return <details className="duel-history duel-review" onToggle={e => { if (e.currentTarget.open) load(); }}>
    <summary>Compare answers and Scripture</summary>
    {loading && <p role="status">Loading review…</p>}
    {error && <p role="alert">{error} <button className="compact-button" onClick={load}>Retry</button></p>}
    {review?.map((r, i) => <article className="duel-review-item" key={r.questionId}>
      <h3>{i + 1}. {r.question}</h3>
      <p>You · {r.yourAnswer ?? "No answer"} · {r.yourCorrect ? "Correct" : "Incorrect"}</p>
      <p>Friend · {r.friendAnswer ?? "No answer"} · {r.friendCorrect ? "Correct" : "Incorrect"}</p>
      <p><strong>Answer · {r.correctAnswer}</strong></p>
      <p className="duel-history-summary">Scripture · {r.reference}</p>
      <QuestionReportButton questionId={r.questionId} />
    </article>)}
  </details>;
}
