"use client";

import { useEffect, useState } from "react";
import { LEVELS, LEVEL_INFO, TIME_LIMIT, type Difficulty } from "@/lib/questions";

import { readProgress, saveLevelResult, type Progress as RecordMap } from "@/lib/level-progress";
export { readProgress, saveLevelResult };

export function LevelPicker({ value, onChange }: { value: Difficulty; onChange: (d: Difficulty) => void }) {
  const [progress, setProgress] = useState<RecordMap>({});
  useEffect(() => {
    const update = () => setProgress(readProgress());
    update();
    window.addEventListener("level-progress", update);
    return () => window.removeEventListener("level-progress", update);
  }, []);
  const mastered = [...LEVELS].reverse().find(d => (progress[d]?.perfect ?? 0) >= 3);
  return <fieldset className="min-w-0 space-y-3">
    <legend className="mb-2 text-lg font-black text-slate-800">Choose your level</legend>
    <p className="text-sm text-slate-500">Player rank · {mastered ? LEVEL_INFO[mastered].name : "Unranked"}</p>
    <div className="grid gap-2 sm:grid-cols-2">
      {LEVELS.map(d => <label key={d} className={`relative flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-3 transition ${value === d ? "border-indigo-600 bg-indigo-50 text-indigo-950" : "border-slate-200 bg-white text-slate-700"}`}>
        <input type="radio" name="difficulty" value={d} checked={value === d} onChange={() => onChange(d)} className="mt-1 accent-indigo-600" />
        <span className="min-w-0">
          <span className="block font-black">{LEVEL_INFO[d].name}</span>
          <span className="mt-1 block text-xs">{LEVEL_INFO[d].description}</span>
          <span className="mt-2 block text-xs font-bold">{LEVEL_INFO[d].weight} pt / answer · {TIME_LIMIT[d]}s</span>
          <span className="mt-1 block text-xs text-slate-500">{progress[d]?.perfect ?? 0}/3 perfect rounds</span>
        </span>
      </label>)}
    </div>
    <p className="text-xs text-slate-500">Three perfect rounds earn a rank. Higher levels contribute more church points.</p>
  </fieldset>;
}

export function LevelFeedback({ level, correct, progress, onChoose }: {
  level: Difficulty; correct: number; progress: RecordMap; onChoose: (d: Difficulty) => void;
}) {
  const i = LEVELS.indexOf(level);
  const next = LEVELS[Math.min(i + 1, 3)];
  const perfect = progress[level]?.perfect ?? 0;
  const recommended = correct === 5 && perfect >= 3 ? next : correct <= 2 && i > 0 ? LEVELS[i - 1] : level;
  const messages = correct <= 2
    ? ["The Bereans searched the Scriptures daily. Your Bible might be asking for a reunion.", "Even the Bereans checked the text. Time for a little more chapter and verse."]
    : correct < 5 ? ["Good progress. A little more study could turn those misses into a clean sweep."]
    : ["Well played. Keep growing in knowledge and wisdom."];
  const message = messages[(progress[level]?.rounds ?? 0) % messages.length];
  return <section className="rounded-3xl bg-amber-50 p-4 text-slate-800 ring-1 ring-amber-200" aria-live="polite">
    <p className="text-xs font-bold uppercase tracking-wide text-amber-800">{LEVEL_INFO[level].name} · Round reflection</p>
    <p className="mt-2 font-semibold">{message}</p>
    <p className="mt-2 text-sm">{correct === 5 && perfect >= 3 && i < 3
      ? "Three perfect rounds earned. Try the next level."
      : correct <= 2 && i > 0 ? "Try a lower level to build confidence."
      : i === 3 && perfect >= 3 ? "Elder rank earned. Keep defending your knowledge."
      : "Try this level again to build your record."}</p>
    {recommended !== level && <button onClick={() => onChoose(recommended)} className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white">Choose {LEVEL_INFO[recommended].name}</button>}
  </section>;
}
