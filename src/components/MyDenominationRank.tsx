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
  return <section className="rounded-2xl bg-indigo-50 p-4 text-indigo-950 ring-1 ring-indigo-200" aria-label="Your denomination standing">
    <p className="text-xs font-bold uppercase tracking-wide">All-time standing</p>
    <div className="mt-1 flex items-center justify-between gap-3">
      <div><h2 className="font-black">{profile.denomName}</h2>
        <p className="text-sm">{!firebaseConfigured ? "Online rankings unavailable" : status === "loading" ? "Loading rank…" :
          status === "error" ? "Rank temporarily unavailable" : standing ? `${standing.points.toLocaleString()} points` : "Play a round to earn a rank"}</p>
      </div>
      {standing && <strong className="text-3xl font-black">#{standing.rank.toLocaleString()}</strong>}
    </div>
  </section>;
}
