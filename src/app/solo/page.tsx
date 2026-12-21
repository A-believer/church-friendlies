"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import QuizRunner, { type AnswerResult } from "@/components/QuizRunner";
import { SaveStatus } from "@/components/AnswerReview";
import ResultExtras from "@/components/ResultExtras";
import TopBar from "@/components/TopBar";
import { pickQuestionIds, QUESTIONS_PER_GAME, type Difficulty } from "@/lib/questions";
import { useProfile } from "@/lib/profile";
import { recordGame } from "@/lib/leaderboard";
import { firebaseConfigured } from "@/lib/firebase";

import { LevelPicker, LevelFeedback, readProgress, saveLevelResult } from "@/components/LevelExperience";

type Phase = "intro" | "countdown" | "playing" | "done";

export default function SoloPage() {
  const { profile, loaded } = useProfile();
  const [level, setLevel] = useState<Difficulty>("easy");
  const [roundLevel, setRoundLevel] = useState<Difficulty>("easy");
  const [progress, setProgress] = useState(readProgress);
  const [phase, setPhase] = useState<Phase>("intro");
  const [ids, setIds] = useState<string[]>([]);
  const [seed, setSeed] = useState("");
  const [count, setCount] = useState(3);
  const [results, setResults] = useState<AnswerResult[]>([]);
  const [score, setScore] = useState(0);
  const [rank, setRank] = useState<number | null>(null);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error" | "offline">("idle");

  const start = () => {
    setRoundLevel(level);
    setIds(pickQuestionIds(level));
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
      setProgress(saveLevelResult(level, r.filter(x => x.correct).length));
      setResults(r);
      setScore(total);
      setPhase("done");
      if (!profile) return;
      if (!firebaseConfigured) return setSave("offline");
      setSave("saving");
      try {
        setRank(await recordGame(profile, total, false, "solo", level));
        setSave("saved");
      } catch (e) {
        console.error(e);
        setSave("error");
      }
    },
    [profile, level]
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
      correct === 5 ? "You answered every question correctly." :
      correct >= 3 ? "Review your answers or play again." :
      "Review the answers and try another quiz.";
    return (
      <div className="flex flex-col gap-4">
        <TopBar title="Solo Walk — Results" />
        <div className="animate-pop rounded-3xl bg-indigo-600 p-6 text-center text-white shadow-lg shadow-indigo-200">
          <p className="text-sm font-semibold text-indigo-200">You scored</p>
          <p className="text-6xl font-black">{score}</p>
          <p className="mt-1 font-bold">{correct}/{QUESTIONS_PER_GAME} correct</p>
          <p className="mt-2 text-sm text-indigo-100">{msg}</p>
        </div>
        <LevelFeedback level={roundLevel} correct={correct} progress={progress} onChoose={d => { setLevel(d); setPhase("intro"); }} />
        <SaveStatus state={save} rank={rank} church={profile.denomName} />
        <div className="grid gap-3">
          <button onClick={start} className="h-12 rounded-2xl bg-amber-400 font-extrabold text-indigo-950 active:scale-[0.98]">
            Play again
          </button>
          <Link href="/" className="flex h-12 items-center justify-center rounded-2xl bg-white font-extrabold text-slate-700 ring-1 ring-slate-200">Home</Link>
        </div>
        <ResultExtras results={results} profile={profile} />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <TopBar title="Solo Walk" />
      <div className="animate-fade-in flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <span className="text-7xl">🙏</span>
        <div>
          <h2 className="text-2xl font-black text-slate-800">Ready for a solo quiz?</h2>
          <p className="mt-2 text-slate-500">
            {QUESTIONS_PER_GAME} Bible questions
            <br />
            15–8 seconds per question. Earn 1–5 points per correct answer.
          </p>
        </div>
        <LevelPicker value={level} onChange={setLevel} />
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
