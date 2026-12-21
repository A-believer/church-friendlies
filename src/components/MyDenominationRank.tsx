"use client";
import { useEffect, useState } from "react";
import { denominationRank } from "@/lib/leaderboard";
import { savePlayerProfile } from "@/lib/player-profile";
import { firebaseConfigured } from "@/lib/firebase";
import type { Profile } from "@/lib/profile";

export default function MyDenominationRank({ profile }: { profile: Profile }) {
  const [standing, setStanding] = useState<{ rank: number; points: number } | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    if (!firebaseConfigured) return;
    let active = true;
    const load = async () => {
      try {
        await savePlayerProfile(profile);
        const result = await denominationRank();
        if (active) { setStanding(result); setStatus("ready"); }
      } catch { if (active) setStatus("error"); }
    };
    void load();
    const timer = setInterval(load, 60_000);
    window.addEventListener("focus", load);
    return () => { active = false; clearInterval(timer); window.removeEventListener("focus", load); };
  }, [profile]);
  return <details className="standing-summary">
    <summary><span>All-time church standing</span><strong>{standing ? "#" + standing.rank.toLocaleString() : "—"}</strong>
      <span className="standing-chevron" aria-hidden>⌄</span></summary>
    <div className="standing-detail"><strong>{profile.denomName}</strong>
      <p>{!firebaseConfigured ? "Online rankings unavailable" : status === "loading" ? "Loading rank…" :
        status === "error" ? "Rank temporarily unavailable" : standing ? standing.points.toLocaleString() + " points · All time" : "Play a round to earn a rank"}</p>
    </div>
  </details>;
}
