"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import QuizRunner, { type AnswerResult } from "@/components/QuizRunner";
import AnswerReview from "@/components/AnswerReview";
import { SaveStatus } from "@/components/AnswerReview";
import TopBar from "@/components/TopBar";
import InfoButton from "@/components/InfoButton";
import FeatureBanner from "@/components/FeatureBanner";
import { useProfile } from "@/lib/profile";
import { finishGame } from "@/lib/leaderboard";

export default function DailyPage() {
  const { profile, loaded } = useProfile();
  const [playing, setPlaying] = useState(false);
  const [results, setResults] = useState<AnswerResult[] | null>(null);
  const [score, setScore] = useState(0);
  const [roundId, setRoundId] = useState("");
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [rank, setRank] = useState<number | null>(null);
  const saveRound = useCallback(async (id: string) => {
    setSave("saving");
    try { setRank(await finishGame(id)); setSave("saved"); }
    catch { setSave("error"); }
  }, []);
  const finish = useCallback((answers: AnswerResult[], total: number, id: string) => {
    setResults(answers); setScore(total); setRoundId(id); void saveRound(id);
  }, [saveRound]);

  if (!loaded) return null;
  if (!profile) return <><TopBar title="Daily Faith Challenge" /><p>Set up your church profile to play.</p>
    <Link href="/" className="invite-action">Set up profile</Link></>;
  if (results) return <div className="flex flex-col gap-4">
    <TopBar title="Daily challenge results" />
    <FeatureBanner kind="standing">
      <div><p className="feature-eyebrow">Today’s score</p>
        <p className="text-5xl font-black">{results.filter(r => r.correct).length}/{results.length}</p>
        <p>{score} church points</p>
        <p>Come back tomorrow for a new challenge.</p></div>
    </FeatureBanner>
    <SaveStatus state={save} rank={rank} church={profile.denomName} onRetry={() => void saveRound(roundId)} />
    <h2 className="text-xl font-black">Review your answers</h2>
    <AnswerReview results={results} />
    <Link href="/" className="invite-action">Back home</Link>
  </div>;
  if (playing) return <QuizRunner level="easy" profile={profile} daily onFinish={finish} />;
  return <div className="flex flex-col gap-4">
    <TopBar title="Daily Faith Challenge" />
    <FeatureBanner kind="daily">
      <p className="feature-eyebrow">Church Friendlies · Daily</p>
      <h2 className="text-3xl font-black">Five questions. One daily challenge.</h2>
      <p className="mt-2">Answer one question from each difficulty, from Beginner to Elder, and review the Scripture references afterward.</p>
      <InfoButton title="Daily scoring">One scored attempt per day. A new challenge arrives at the end of the day. Correct answers earn church points, and completing the challenge earns bonus XP.</InfoButton>
    </FeatureBanner>
    <button className="invite-action" onClick={() => setPlaying(true)}>Start or resume today’s challenge</button>
  </div>;
}
