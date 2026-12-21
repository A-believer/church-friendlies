"use client";

import { useEffect, useRef, useState } from "react";
import AnswerReview from "./AnswerReview";
import ShareInvite from "./ShareInvite";
import type { AnswerResult } from "./QuizRunner";
import { useProfile, type Profile } from "@/lib/profile";
import { savePlayerProfile } from "@/lib/player-profile";
import { firebaseConfigured } from "@/lib/firebase";

export default function ResultExtras({ results, profile }: { results: AnswerResult[]; profile: Profile }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { setProfile } = useProfile();
  const [showInvite, setShowInvite] = useState(false);
  useEffect(() => {
    try {
      const key = "churchfriendlies.firstGameInviteShown";
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "yes");
      // Show the invitation once after a completed game on this browser.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowInvite(true);
    } catch {
      // The game remains usable if browser storage is unavailable.
    }
  }, []);
  useEffect(() => {
    if (profile.denomKey !== "unaffiliated" || localStorage.getItem("churchfriendlies.discoveryShown")) return;
    dialog.current?.showModal();
    localStorage.setItem("churchfriendlies.discoveryShown", "yes");
  }, [profile.denomKey]);
  return (
    <>
      {showInvite && <section data-scroll-reveal className="share-panel" aria-label="Invite after your first game">
        <div className="min-w-0 flex-1">
          <h2 className="font-black">Invite your friends</h2>
          <p className="text-sm text-slate-500">
            {profile.denomKey === "unaffiliated"
              ? "Share Church Friendlies so others can play Bible quizzes too."
              : "Challenge a friend from another church to the same five questions."}
          </p>
        </div>
        <ShareInvite profile={profile} onProfileChange={p => {
          setProfile(p);
          if (firebaseConfigured) void savePlayerProfile(p).catch(() => {});
        }} />
        <button className="text-sm font-bold text-slate-500" onClick={() => setShowInvite(false)}>Dismiss</button>
      </section>}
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
