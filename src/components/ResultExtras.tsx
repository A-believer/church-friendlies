"use client";

import { useEffect, useRef } from "react";
import { useState } from "react";
import AnswerReview from "./AnswerReview";
import type { AnswerResult } from "./QuizRunner";
import type { Profile } from "@/lib/profile";
import Link from "next/link";
import { ensureSignedIn } from "@/lib/firebase";
import { gameRequest } from "@/lib/game-client";
import { addLocalQuestionMisses, mergeQuestionReviews, writeMergedQuestionReviews, type ReviewRecord } from "@/lib/question-review-client";
import { recordRoundForProgressReminder } from "@/lib/progress-reminder";

export default function ResultExtras({ results, profile, roundId }: { results: AnswerResult[]; profile: Profile; roundId?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (roundId) recordRoundForProgressReminder(roundId);
    if (profile.denomKey !== "unaffiliated" || localStorage.getItem("churchfriendlies.discoveryShown")) return;
    dialog.current?.showModal();
    localStorage.setItem("churchfriendlies.discoveryShown", "yes");
  }, [profile.denomKey, roundId]);
  return (
    <>
      <details className="rounded-2xl bg-white ring-1 ring-slate-200">
        <summary className="cursor-pointer px-4 py-3 font-bold text-slate-700">View answer details</summary>
        <div className="p-3"><AnswerReview results={results} /></div>
      </details>
      <MissedPracticePrompt results={results} />
      <dialog ref={dialog} className="m-auto w-[min(90vw,24rem)] rounded-3xl bg-white p-6 text-center shadow-xl">
        <p className="text-4xl" aria-hidden>⛪</p>
        <h2 className="mt-3 text-xl font-black text-slate-800">Explore churches near you?</h2>
        <p className="mt-2 text-sm text-slate-600">You can discover churches in your area on Google Maps. It may ask for location permission.</p>
        <div className="mt-4 grid gap-2">
          <a href="https://www.google.com/maps/search/churches+near+me/" target="_blank" rel="noopener noreferrer"
            onClick={() => dialog.current?.close()} className="rounded-xl bg-indigo-600 px-4 py-3 font-bold text-white">
            View churches on Google Maps
          </a>
          <button onClick={() => dialog.current?.close()} className="rounded-xl bg-slate-100 px-4 py-3 font-bold text-slate-700">Not now</button>
        </div>
      </dialog>
    </>
  );
}

function MissedPracticePrompt({ results }: { results: AnswerResult[] }) {
  const missed = results.filter(result => !result.correct).map(result => result.question);
  const [count, setCount] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!missed.length) return;
    let active = true;
    void ensureSignedIn().then(async user => {
      const local = addLocalQuestionMisses(user.uid, missed);
      if (active) { setCount(local.length); setReady(true); }
      try {
        const saved = await gameRequest<{ items: ReviewRecord[] }>({ action: "question-review-state" });
        const merged = mergeQuestionReviews(saved.items, local);
        writeMergedQuestionReviews(user.uid, merged);
        if (active) setCount(merged.length);
      } catch { /* keep the local-first queue for the next connection */ }
    }).catch(() => {});
    return () => { active = false; };
  // The finished round is immutable for this mounted result screen.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!missed.length || !ready) return null;
  return <section className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
    <h2 className="font-extrabold text-amber-950">Practice the questions you missed</h2>
    <p className="mt-1 text-sm text-amber-900">{missed.length} question{missed.length === 1 ? "" : "s"} saved for review. You can retry now and revisit missed ones tomorrow.</p>
    <Link className="mt-3 inline-flex rounded-xl bg-amber-800 px-4 py-2 font-bold text-white" href="/review">
      Open review queue{count > missed.length ? ` · ${count} saved` : ""}
    </Link>
  </section>;
}
