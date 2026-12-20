"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import QuizRunner, { type AnswerResult } from "@/components/QuizRunner";
import AnswerReview, { SaveStatus } from "@/components/AnswerReview";
import TopBar from "@/components/TopBar";
import { pickQuestionIds, QUESTIONS_PER_GAME } from "@/lib/questions";
import { useProfile } from "@/lib/profile";
import { recordGame } from "@/lib/leaderboard";
import { firebaseConfigured } from "@/lib/firebase";

type Phase = "intro" | "countdown" | "playing" | "done";

export default function SoloPage() {
  const { profile, loaded } = useProfile();
  const [phase, setPhase] = useState<Phase>("intro");
  const [ids, setIds] = useState<string[]>([]);
  const [seed, setSeed] = useState("");
  const [count, setCount] = useState(3);
  const [results, setResults] = useState<AnswerResult[]>([]);
  const [score, setScore] = useState(0);
  const [rank, setRank] = useState<number | null>(null);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error" | "offline">("idle");

  const start = () => {
    setIds(pickQuestionIds());
    setSeed(String(Math.random()));
    setResults([]);
    setScore(0);
    setRank(null);
    setSave("idle");
    setPhase("countdown");
    setCount(3);
    let c = 3;
    const t = setInterval(() => {
      c -= 1;
      setCount(c);
      if (c <= 0) {
        clearInterval(t);
        setPhase("playing");
      }
    }, 800);
  };

  const finish = useCallback(
    async (r: AnswerResult[], total: number) => {
      setResults(r);
      setScore(total);
      setPhase("done");
      if (!profile) return;
      if (!firebaseConfigured) return setSave("offline");
      setSave("saving");
      try {
        setRank(await recordGame(profile, total, false, "solo"));
        setSave("saved");
      } catch (e) {
        console.error(e);
        setSave("error");
      }
    },
    [profile]
  );

  if (!loaded) return null;
  if (!profile) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="text-slate-600">Tell us your church first.</p>
        <Link href="/" className="rounded-2xl bg-indigo-600 px-6 py-3 font-bold text-white">Set up</Link>
      </div>
    );
  }

  if (phase === "countdown") {
    return (
      <div className="flex flex-1 items-center justify-center">
        <span key={count} className="animate-pop text-8xl font-black text-indigo-600">
          {count > 0 ? count : "Go!"}
        </span>
      </div>
    );
  }

  if (phase === "playing") {
    return <QuizRunner questionIds={ids} seed={seed} onFinish={finish} />;
  }

  if (phase === "done") {
    const correct = results.filter((r) => r.correct).length;
    const msg =
      correct === 5 ? "Well done, good and faithful servant! 🙌" :
      correct >= 3 ? "Great job! Keep studying the Word 📖" :
      "Keep going — “Study to show thyself approved” 💪";
    return (
      <div className="flex flex-col gap-4">
        <TopBar title="Solo Walk — Results" />
        <div className="animate-pop rounded-3xl bg-indigo-600 p-6 text-center text-white shadow-lg shadow-indigo-200">
          <p className="text-sm font-semibold text-indigo-200">You scored</p>
          <p className="text-6xl font-black">{score}</p>
          <p className="mt-1 font-bold">{correct}/{QUESTIONS_PER_GAME} correct</p>
          <p className="mt-2 text-sm text-indigo-100">{msg}</p>
        </div>
        <SaveStatus state={save} rank={rank} church={profile.denomName} />
        <div className="grid gap-3">
          <button onClick={start} className="h-12 rounded-2xl bg-amber-400 font-extrabold text-indigo-950 active:scale-[0.98]">
            Play again
          </button>
          <Link href="/" className="flex h-12 items-center justify-center rounded-2xl bg-white font-extrabold text-slate-700 ring-1 ring-slate-200">Home</Link>
        </div>
        <h3 className="mt-2 font-extrabold text-slate-700">Review</h3>
        <AnswerReview results={results} />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <TopBar title="Solo Walk" />
      <div className="animate-fade-in flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <span className="text-7xl">🙏</span>
        <div>
          <h2 className="text-2xl font-black text-slate-800">Ready, {profile.denomAbbr} saint?</h2>
          <p className="mt-2 text-slate-500">
            {QUESTIONS_PER_GAME} questions · from Novice to Expert
            <br />
            15–25 seconds each. Every correct answer earns 1 point.
          </p>
        </div>
        <button
          onClick={start}
          className="h-14 w-full rounded-2xl bg-indigo-600 text-lg font-extrabold text-white shadow-md shadow-indigo-200 active:scale-[0.98]"
        >
          Start
        </button>
      </div>
    </div>
  );
}
