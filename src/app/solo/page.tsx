"use client";

import { useCallback, useState } from "react";
import QuizRunner, { type AnswerResult } from "@/components/QuizRunner";
import { SaveStatus } from "@/components/AnswerReview";
import ResultExtras from "@/components/ResultExtras";
import GameSetup from "@/components/GameSetup";
import SectionArt from "@/components/SectionArt";
import TopBar from "@/components/TopBar";
import RoundActions from "@/components/RoundActions";
import { LEVELS, QUESTIONS_PER_GAME, type Difficulty } from "@/lib/questions";
import { useProfile } from "@/lib/profile";
import { finishGame } from "@/lib/leaderboard";
import { firebaseConfigured } from "@/lib/firebase";
import ProfileSetup from "@/components/ProfileSetup";
import { savePlayerProfile } from "@/lib/player-profile";

import { LevelFeedback, readProgress, saveLevelResult } from "@/components/LevelExperience";

type Phase = "intro" | "playing" | "done";

export default function SoloPage() {
  const { profile, setProfile, loaded } = useProfile();
  const [level, setLevel] = useState<Difficulty>("easy");
  const [roundLevel, setRoundLevel] = useState<Difficulty>("easy");
  const [progress, setProgress] = useState(readProgress);
  const [phase, setPhase] = useState<Phase>("intro");
  const [results, setResults] = useState<AnswerResult[]>([]);
  const [score, setScore] = useState(0);
  const [rank, setRank] = useState<number | null>(null);
  const [roundId, setRoundId] = useState("");
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error" | "offline">("idle");

  const start = () => {
    const requested = new URLSearchParams(window.location.search).get("level");
    const selectedLevel = LEVELS.includes(requested as Difficulty) ? requested as Difficulty : level;
    setLevel(selectedLevel);
    setRoundLevel(selectedLevel);
    setResults([]);
    setScore(0);
    setRank(null);
    setSave("idle");
    setPhase("playing");
  };

  const finish = useCallback(
    async (r: AnswerResult[], total: number, roundId: string) => {
      setRoundId(roundId);
      setProgress(saveLevelResult(roundLevel, r.filter(x => x.correct).length));
      setResults(r);
      setScore(total);
      setPhase("done");
      if (!firebaseConfigured) return setSave("offline");
      if (!profile) return;
      setSave("saving");
      try {
        setRank(await finishGame(roundId));
        setSave("saved");
      } catch (e) {
        console.error(e);
        setSave("error");
      }
    },
    [profile, roundLevel]
  );

  if (!loaded) return null;
  if (phase === "playing") {
    return <QuizRunner level={roundLevel} profile={profile ?? undefined} onFinish={finish} />;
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
          <SectionArt kind="standing" className="result-art" />
          <p className="text-sm font-semibold text-indigo-200">You scored</p>
          <p className="text-6xl font-black">{score}</p>
          <p className="mt-1 font-bold">{correct}/{QUESTIONS_PER_GAME} correct</p>
          <p className="mt-2 text-sm text-indigo-100">{msg}</p>
        </div>
        {profile && firebaseConfigured && <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
          <h2 className="font-black">Take your progress to another device</h2>
          <p className="my-2 text-sm text-slate-600">Link Google to restore this progress on another device. A recovery key is available as an optional backup.</p>
          <a className="account-button inline-block" href="/account">Save or restore progress</a>
        </section>}
        <RoundActions level={level} onLevel={setLevel} onReplay={start} busy={save === "saving"} />
        <LevelFeedback level={roundLevel} correct={correct} progress={progress} />
        {!profile && <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
          <h2 className="text-lg font-black">Want to save your name or score for a church?</h2>
          <p className="my-2 text-sm text-slate-600">You can keep playing as a guest. Add a name and church to include this round in the church leaderboard.</p>
          <ProfileSetup onSave={async p => {
            setProfile(p);
            if (firebaseConfigured) await savePlayerProfile(p);
            setSave("saving");
            try { setRank(await finishGame(roundId, p)); setSave("saved"); } catch { setSave("error"); }
          }} />
          <button className="mt-3 rounded-xl bg-slate-100 px-4 py-2 font-bold" disabled={save === "saving"} onClick={async () => {
            setSave("saving");
            try { setRank(await finishGame(roundId)); setSave("saved"); } catch { setSave("error"); }
          }}>Continue as guest</button>
        </section>}
        {(profile || save !== "idle") && <SaveStatus state={save} rank={rank} church={profile?.denomName ?? "Guest"} onRetry={() => {
          setSave("saving");
          finishGame(roundId, profile ?? undefined).then(position => { setRank(position); setSave("saved"); }).catch(() => setSave("error"));
        }} />}
        <ResultExtras results={results} profile={profile ?? { denomKey: "guest", denomName: "Guest", denomAbbr: "GUEST", country: "Unknown" }} roundId={roundId} />
      </div>
    );
  }

  return <GameSetup mode="solo" level={level} onLevel={setLevel} onStart={start} />;
}
