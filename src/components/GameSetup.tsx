"use client";
import { LevelPicker } from "./LevelExperience";
import TopBar from "./TopBar";
import InfoButton from "./InfoButton";
import FeatureBanner from "./FeatureBanner";
import SectionArt from "./SectionArt";
import { SupportCard } from "./AppSupport";
import type { ReactNode } from "react";
import { LEVEL_INFO, TIME_LIMIT, QUESTIONS_PER_GAME, type Difficulty } from "@/lib/questions";

export default function GameSetup({ mode, level, onLevel, onStart, error, starting, battleInvite }: {
  mode: "solo" | "battle"; level: Difficulty; onLevel: (d: Difficulty) => void; onStart: () => void; error?: string | null; starting?: boolean;
  battleInvite?: ReactNode;
}) {
  const battle = mode === "battle";
  return <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
    <TopBar title={battle ? "Church Battle" : "Solo Walk"} />
    <FeatureBanner kind={battle ? "rivals" : "book"}>
      <p className="feature-eyebrow">{battle ? "Head to head" : "Individual practice"}</p>
      <h2 className="mt-1 text-2xl font-black">{battle ? "Challenge a player" : "Test your Bible knowledge"}</h2>
      <div className="mt-2"><InfoButton title={battle ? "Church battle" : "Solo Walk"}>{battle
        ? "Play the same questions as another player. The highest score wins."
        : "Take a timed round, earn points for your church and gain individual XP."}</InfoButton></div>
      <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
        <span className="feature-chip">{QUESTIONS_PER_GAME} questions</span>
        <span className="feature-chip">{battle ? "Two players" : "Solo play"}</span>
      </div>
    </FeatureBanner>
    <LevelPicker value={level} onChange={onLevel} />
    {battle && <section className="battle-options">
      <div className="section-title"><SectionArt kind="rivals" /><div><h2>Find a battle</h2><p>Choose matchmaking or invite a friend.</p></div></div>
      <div className="battle-option-actions">
        <button onClick={onStart} disabled={starting} className="compact-button compact-primary">
          {starting ? "Loading questions…" : "Match me"}
        </button>
        {battleInvite}
      </div>
    </section>}
    <section data-scroll-reveal className="round-summary">
      <div className="section-title"><SectionArt kind="quiz" />
        <p className="text-xs font-bold uppercase tracking-wide">Your round</p></div>
      <p className="mt-1 font-black text-slate-800">{LEVEL_INFO[level].name} · {TIME_LIMIT[level]} seconds per question</p>
      <p className="mt-1 text-sm text-slate-500">Up to {QUESTIONS_PER_GAME * LEVEL_INFO[level].weight} points for your church.</p>
      {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {!battle && <button onClick={onStart} disabled={starting} className="compact-button compact-primary mt-4">
        {starting ? "Loading questions…" : "Start solo round"}
      </button>}
    </section>
    <SupportCard />
  </div>;
}
