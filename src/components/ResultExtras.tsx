"use client";

import { useEffect, useRef } from "react";
import AnswerReview from "./AnswerReview";
import type { AnswerResult } from "./QuizRunner";
import type { Profile } from "@/lib/profile";

export default function ResultExtras({ results, profile }: { results: AnswerResult[]; profile: Profile }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (profile.denomKey !== "unaffiliated" || localStorage.getItem("churchfriendlies.discoveryShown")) return;
    dialog.current?.showModal();
    localStorage.setItem("churchfriendlies.discoveryShown", "yes");
  }, [profile.denomKey]);
  return (
    <>
      <details className="rounded-2xl bg-white ring-1 ring-slate-200">
        <summary className="cursor-pointer px-4 py-3 font-bold text-slate-700">View answer details</summary>
        <div className="p-3"><AnswerReview results={results} /></div>
      </details>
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
