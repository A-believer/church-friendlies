"use client";

import Link from "next/link";
import { useId } from "react";
import { LEVELS, LEVEL_INFO, TIME_LIMIT, type Difficulty } from "@/lib/questions";
import ControlIcon from "./ControlIcon";

export default function RoundActions({ level, onLevel, onReplay, battle = false, busy = false }: {
  level: Difficulty; onLevel: (level: Difficulty) => void; onReplay: () => void; battle?: boolean; busy?: boolean;
}) {
  const name = useId();
  return <section className="round-actions" aria-label="Next round">
    <fieldset className="min-w-0">
      <legend className="round-actions-title"><ControlIcon name="sliders" size={18} /> Change difficulty</legend>
      <div className="level-chips">
        {LEVELS.map(d => <label key={d} className="level-chip" title={`${TIME_LIMIT[d]} seconds per question`}>
          <input type="radio" name={name} checked={level === d} onChange={() => onLevel(d)} />
          <span>{LEVEL_INFO[d].name}</span>
        </label>)}
      </div>
    </fieldset>
    <div className="compact-actions">
      <button className="compact-button compact-primary" disabled={busy} onClick={onReplay}>
        <ControlIcon name="repeat" size={18} /> {battle ? "Battle again" : "Play again"}
      </button>
      <Link href="/" className="compact-button icon-button" aria-label="Home" title="Home"><ControlIcon name="home" /></Link>
    </div>
  </section>;
}
