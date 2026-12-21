"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import QuizRunner, { type AnswerResult } from "@/components/QuizRunner";
import { SaveStatus } from "@/components/AnswerReview";
import ResultExtras from "@/components/ResultExtras";
import GameSetup from "@/components/GameSetup";
import TopBar from "@/components/TopBar";
import RoundActions from "@/components/RoundActions";
import { QUESTIONS_PER_GAME, type Difficulty, type Question } from "@/lib/questions";
import { loadQuestionBank, selectQuestions } from "@/lib/question-bank";
import { useProfile } from "@/lib/profile";
import { recordGame } from "@/lib/leaderboard";
import { firebaseConfigured } from "@/lib/firebase";

import { LevelFeedback, readProgress, saveLevelResult } from "@/components/LevelExperience";

type Phase = "intro" | "countdown" | "playing" | "done";

export default function SoloPage() {
  const { profile, loaded } = useProfile();
  const [level, setLevel] = useState<Difficulty>("easy");
  const [roundLevel, setRoundLevel] = useState<Difficulty>("easy");
  const [progress, setProgress] = useState(readProgress);
  const [phase, setPhase] = useState<Phase>("intro");
  const [ids, setIds] = useState<string[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [seed, setSeed] = useState("");
  const [count, setCount] = useState(3);
  const [results, setResults] = useState<AnswerResult[]>([]);
  const [score, setScore] = useState(0);
  const [rank, setRank] = useState<number | null>(null);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error" | "offline">("idle");

  const start = async () => {
    if (starting) return;
    setStarting(true); setError("");
    let selected: Question[];
    try { selected = selectQuestions(await loadQuestionBank(), level); }
    catch (err) {
      setError(err instanceof Error ? err.message : "Could not load questions.");
      setPhase("intro"); setStarting(false); return;
    }
    setStarting(false);
    setQuestions(selected);
    setRoundLevel(level);
    setIds(selected.map(q => q.id));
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
    return <QuizRunner questionIds={ids} questions={questions} seed={seed} onFinish={finish} />;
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
        <RoundActions level={level} onLevel={setLevel} onReplay={() => void start()} busy={starting || save === "saving"} />
        <LevelFeedback level={roundLevel} correct={correct} progress={progress} />
        <SaveStatus state={save} rank={rank} church={profile.denomName} />
        <ResultExtras results={results} profile={profile} />
      </div>
    );
  }

  return <GameSetup mode="solo" level={level} onLevel={setLevel} onStart={() => void start()} error={error} starting={starting} />;
}
