"use client";

import { useId } from "react";
import { LEVELS, LEVEL_INFO, TIME_LIMIT, type Difficulty } from "@/lib/questions";
import ControlIcon from "./ControlIcon";
import { usePlayerLevel } from "@/lib/use-player-level";
import { DIFFICULTY_UNLOCK } from "@/lib/game-unlocks";
import GameMenuLink from "./GameMenuLink";

export default function RoundActions({ level, onLevel, onReplay, battle = false, busy = false }: {
  level: Difficulty; onLevel: (level: Difficulty) => void; onReplay: () => void; battle?: boolean; busy?: boolean;
}) {
  const name = useId();
  const player = usePlayerLevel();
  return <section className="round-actions" aria-label="Next round">
    <fieldset className="min-w-0">
      <legend className="round-actions-title"><ControlIcon name="sliders" size={18} /> Change difficulty</legend>
      <div className="level-chips">
        {LEVELS.map(d => <label key={d} className="level-chip" title={`${TIME_LIMIT[d]} seconds per question`}>
          <input type="radio" name={name} checked={level === d} disabled={player.level < DIFFICULTY_UNLOCK[d]} onChange={() => onLevel(d)} />
          <span>{LEVEL_INFO[d].name}{player.level < DIFFICULTY_UNLOCK[d] ? ` · Lv ${DIFFICULTY_UNLOCK[d]}` : ""}</span>
        </label>)}
      </div>
    </fieldset>
    <div className="compact-actions">
      <button className="compact-button compact-primary" disabled={busy} onClick={onReplay}>
        <ControlIcon name="repeat" size={18} /> {battle ? "New battle" : "Play again"}
      </button>
      <GameMenuLink />
    </div>
  </section>;
}
