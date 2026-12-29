"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import QuizRunner, { type AnswerResult } from "@/components/QuizRunner";
import AnswerReview from "@/components/AnswerReview";
import { SaveStatus } from "@/components/AnswerReview";
import TopBar from "@/components/TopBar";
import InfoButton from "@/components/InfoButton";
import FeatureBanner from "@/components/FeatureBanner";
import ProfileSetup from "@/components/ProfileSetup";
import { useProfile } from "@/lib/profile";
import { finishGame } from "@/lib/leaderboard";
import { savePlayerProfile } from "@/lib/player-profile";
import { firebaseConfigured } from "@/lib/firebase";
import { recordRoundForProgressReminder } from "@/lib/progress-reminder";

export default function DailyPage() {
  const { profile, setProfile, loaded } = useProfile();
  const [playing, setPlaying] = useState(false);
  const [results, setResults] = useState<AnswerResult[] | null>(null);
  const [score, setScore] = useState(0);
  const [roundId, setRoundId] = useState("");
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [rank, setRank] = useState<number | null>(null);
  useEffect(() => { if (results && roundId) recordRoundForProgressReminder(roundId); }, [results, roundId]);
  const saveRound = useCallback(async (id: string, selectedProfile = profile ?? undefined) => {
    setSave("saving");
    try { setRank(await finishGame(id, selectedProfile)); setSave("saved"); }
    catch { setSave("error"); }
  }, [profile]);
  const finish = useCallback((answers: AnswerResult[], total: number, id: string) => {
    setResults(answers); setScore(total); setRoundId(id);
    if (profile) void saveRound(id, profile);
  }, [profile, saveRound]);

  if (!loaded) return null;
  if (results) return <div className="flex flex-col gap-4">
    <TopBar title="Daily challenge results" />
    <FeatureBanner kind="standing">
      <div><p className="feature-eyebrow">Today’s score</p>
        <p className="text-5xl font-black">{results.filter(r => r.correct).length}/{results.length}</p>
        <p>{score}{profile ? " church points" : " points"}</p>
        <p>Come back tomorrow for a new challenge.</p></div>
    </FeatureBanner>
    {profile && firebaseConfigured && <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
      <h2 className="font-black">Take your progress to another device</h2>
      <p className="my-2 text-sm text-slate-600">Link Google to restore this progress on another device. A recovery key is available as an optional backup.</p>
      <Link className="account-button inline-block" href="/account">Save or restore progress</Link>
    </section>}
    {!profile && <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
      <h2 className="text-lg font-black">Want to save your name or score for a church?</h2>
      <p className="my-2 text-sm text-slate-600">You can keep playing as a guest. Add a name and church to include today’s score in the church leaderboard.</p>
      <ProfileSetup onSave={async p => {
        setProfile(p);
        if (firebaseConfigured) await savePlayerProfile(p);
        await saveRound(roundId, p);
      }} />
      <button className="mt-3 rounded-xl bg-slate-100 px-4 py-2 font-bold" disabled={save === "saving"} onClick={() => void saveRound(roundId, undefined)}>Continue as guest</button>
    </section>}
    {(profile || save !== "idle") && <SaveStatus state={save} rank={rank} church={profile?.denomName ?? "Guest"} onRetry={() => void saveRound(roundId, profile ?? undefined)} />}
    <h2 className="text-xl font-black">Review your answers</h2>
    <AnswerReview results={results} />
    <Link href="/" className="invite-action">Back home</Link>
  </div>;
  if (playing) return <QuizRunner level="easy" profile={profile ?? undefined} daily onFinish={finish} />;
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
