"use client";
import Link from "next/link";
import { LevelPicker } from "./LevelExperience";
import TopBar from "./TopBar";
import InfoButton from "./InfoButton";
import type { ReactNode } from "react";
import { LEVEL_INFO, TIME_LIMIT, QUESTIONS_PER_GAME, type Difficulty } from "@/lib/questions";

export default function GameSetup({ mode, level, onLevel, onStart, error, starting, battleInvite }: {
  mode: "solo" | "battle"; level: Difficulty; onLevel: (d: Difficulty) => void; onStart: () => void; error?: string | null; starting?: boolean;
  battleInvite?: ReactNode;
}) {
  const battle = mode === "battle";
  return <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
    <TopBar title={battle ? "Church Battle" : "Solo Walk"} />
    <section data-scroll-reveal className="rounded-3xl bg-indigo-600 p-5 text-white shadow-sm">
      <p className="text-xs font-bold uppercase tracking-widest text-indigo-200">{battle ? "Head to head" : "Individual practice"}</p>
      <h2 className="mt-1 text-2xl font-black">{battle ? "Challenge another church" : "Test your Bible knowledge"}</h2>
      <div className="mt-2"><InfoButton title={battle ? "Church battle" : "Solo Walk"}>{battle
        ? "Play the same questions as a player from a different denomination. The highest score wins."
        : "Take a timed round, earn points for your church and gain individual XP."}</InfoButton></div>
      <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
        <span className="rounded-full bg-white/20 px-3 py-1">{QUESTIONS_PER_GAME} questions</span>
        <span className="rounded-full bg-white/20 px-3 py-1">{battle ? "Two players" : "Solo play"}</span>
      </div>
    </section>
    <LevelPicker value={level} onChange={onLevel} />
    {battle && <section className="battle-options">
      <div><h2>Find a battle</h2><p>Choose matchmaking or invite a friend from another denomination.</p></div>
      <div className="battle-option-actions">
        <button onClick={onStart} disabled={starting} className="compact-button compact-primary">
          {starting ? "Loading questions…" : "Match me"}
        </button>
        {battleInvite}
      </div>
    </section>}
    <section data-scroll-reveal className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Your round</p>
      <p className="mt-1 font-black text-slate-800">{LEVEL_INFO[level].name} · {TIME_LIMIT[level]} seconds per question</p>
      <p className="mt-1 text-sm text-slate-500">Up to {QUESTIONS_PER_GAME * LEVEL_INFO[level].weight} points for your church.</p>
      {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {!battle && <button onClick={onStart} disabled={starting} className="compact-button compact-primary mt-4">
        {starting ? "Loading questions…" : "Start solo round"}
      </button>}
      <Link href="/" className="mt-3 block text-center text-sm font-semibold text-slate-500 underline">Back to home</Link>
    </section>
  </div>;
}
