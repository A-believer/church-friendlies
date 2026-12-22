"use client";

import { useEffect, useState } from "react";
import { LEVELS, LEVEL_INFO, TIME_LIMIT, type Difficulty } from "@/lib/questions";
import InfoButton from "./InfoButton";
import { DIFFICULTY_UNLOCK } from "@/lib/game-unlocks";
import { usePlayerLevel } from "@/lib/use-player-level";
import GameMenuLink from "./GameMenuLink";

import { readProgress, saveLevelResult, type Progress as RecordMap } from "@/lib/level-progress";
export { readProgress, saveLevelResult };

export function LevelPicker({ value, onChange }: { value: Difficulty; onChange: (d: Difficulty) => void }) {
  const player = usePlayerLevel();
  const [progress, setProgress] = useState<RecordMap>({});
  useEffect(() => {
    const update = () => setProgress(readProgress());
    update();
    window.addEventListener("level-progress", update);
    return () => window.removeEventListener("level-progress", update);
  }, []);
  const mastered = [...LEVELS].reverse().find(d => (progress[d]?.perfect ?? 0) >= 3);
  return <fieldset className="min-w-0 space-y-3">
    <legend className="mb-2 text-lg font-black text-slate-800">Choose difficulty</legend>
    <InfoButton title="Difficulty and mastery">
      <p>Higher difficulties give more church points and XP per correct answer, with more time to read the complex passages at higher levels.</p>
      <p className="mt-2">Three perfect rounds earn mastery at a difficulty. Current mastery · {mastered ? LEVEL_INFO[mastered].name : "Unranked"}.</p>
      <ul className="mt-2">{LEVELS.map(d => <li key={d}>{LEVEL_INFO[d].name} · {LEVEL_INFO[d].description}</li>)}</ul>
    </InfoButton>
    <div className="grid gap-2 sm:grid-cols-2">
      {LEVELS.map(d => <label key={d} className={`relative flex items-start gap-3 rounded-2xl border-2 p-3 transition ${player.level < DIFFICULTY_UNLOCK[d] ? "opacity-65" : ""} ${value === d ? "border-indigo-600 bg-indigo-50 text-indigo-950" : "border-slate-200 bg-white text-slate-700"}`}>
        <input type="radio" name="difficulty" value={d} disabled={player.level < DIFFICULTY_UNLOCK[d]} checked={value === d} onChange={() => onChange(d)} className="mt-1 accent-indigo-600" />
        <span className="min-w-0">
          <span className="block font-black">{LEVEL_INFO[d].name}</span>
          <span className="mt-2 block text-xs font-bold">{LEVEL_INFO[d].weight} pt / answer · {TIME_LIMIT[d]}s</span>
          {player.level < DIFFICULTY_UNLOCK[d] && <span className="mt-1 block text-xs font-bold">🔒 Unlocks at level {DIFFICULTY_UNLOCK[d]}</span>}
        </span>
      </label>)}
    </div>
    {LEVELS.some(d => player.level < DIFFICULTY_UNLOCK[d]) && <GameMenuLink />}
  </fieldset>;
}

export function LevelFeedback({ level, correct, progress }: {
  level: Difficulty; correct: number; progress: RecordMap;
}) {
  const i = LEVELS.indexOf(level);
  const perfect = progress[level]?.perfect ?? 0;
  const messages = correct <= 2
    ? ["The Bereans searched the Scriptures daily. Your Bible might be asking for a reunion.", "Even the Bereans checked the text. Time for a little more chapter and verse."]
    : correct < 5 ? ["Good progress. A little more study could turn those misses into a clean sweep."]
    : ["Well played. Keep growing in knowledge and wisdom."];
  const message = messages[(progress[level]?.rounds ?? 0) % messages.length];
  return <section className="rounded-3xl bg-amber-50 p-4 text-slate-800 ring-1 ring-amber-200" aria-live="polite">
    <p className="text-xs font-bold uppercase tracking-wide text-amber-800">{LEVEL_INFO[level].name} · Round reflection</p>
    <p className="mt-2 font-semibold">{message}</p>
    <p className="mt-2 text-sm">{correct === 5 && perfect >= 3 && i < LEVELS.length - 1
      ? "Three perfect rounds earned. Try the next level."
      : correct <= 2 && i > 0 ? "Try a lower level to build confidence."
      : i === LEVELS.length - 1 && perfect >= 3 ? "Elder rank earned. Keep defending your knowledge."
      : "Try this level again to build your record."}</p>
  </section>;
}
