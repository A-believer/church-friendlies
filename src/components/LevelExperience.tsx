"use client";

import { useEffect, useState } from "react";
import { LEVELS, LEVEL_INFO, TIME_LIMIT, type Difficulty } from "@/lib/questions";
import InfoButton from "./InfoButton";
import { DIFFICULTY_UNLOCK } from "@/lib/game-unlocks";
import { usePlayerLevel } from "@/lib/use-player-level";
import DifficultyArt from "./DifficultyArt";
import SectionArt from "./SectionArt";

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
  return <fieldset className="difficulty-picker">
    <legend className="text-lg font-black">Choose difficulty</legend>
    <InfoButton title="Difficulty and mastery">
      <p>Higher difficulties give more church points and XP per correct answer, with more time to read the complex passages at higher levels.</p>
      <p className="mt-2">Three perfect rounds earn mastery at a difficulty. Current mastery · {mastered ? LEVEL_INFO[mastered].name : "Unranked"}.</p>
      <ul className="mt-2">{LEVELS.map(d => <li key={d}>{LEVEL_INFO[d].name} · {LEVEL_INFO[d].description}</li>)}</ul>
    </InfoButton>
    <div className="difficulty-grid">
      {LEVELS.map(d => {
        const locked = player.level < DIFFICULTY_UNLOCK[d];
        return <label key={d} className="difficulty-card" data-level={d} data-selected={value === d} data-locked={locked}>
          <input type="radio" name="difficulty" value={d} disabled={locked} checked={value === d} onChange={() => onChange(d)} />
          <DifficultyArt level={d} />
          <span className="difficulty-copy"><strong>{LEVEL_INFO[d].name}</strong>
            <small>{LEVEL_INFO[d].weight} pt / answer · {TIME_LIMIT[d]}s</small>
            {locked && <small className="difficulty-lock">Unlocks at level {DIFFICULTY_UNLOCK[d]}</small>}
          </span>
          <span className="difficulty-indicator" aria-hidden="true">{value === d ? "✓" : locked ? "–" : ""}</span>
        </label>;
      })}
    </div>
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
    <div className="section-title"><SectionArt kind="book" />
      <p className="text-xs font-bold uppercase tracking-wide text-amber-800">{LEVEL_INFO[level].name} · Round reflection</p></div>
    <p className="mt-2 font-semibold">{message}</p>
    <p className="mt-2 text-sm">{correct === 5 && perfect >= 3 && i < LEVELS.length - 1
      ? "Three perfect rounds earned. Try the next level."
      : correct <= 2 && i > 0 ? "Try a lower level to build confidence."
      : i === LEVELS.length - 1 && perfect >= 3 ? "Elder rank earned. Keep defending your knowledge."
      : "Try this level again to build your record."}</p>
  </section>;
}
