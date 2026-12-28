"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { denominationRank } from "@/lib/leaderboard";
import { savePlayerProfile } from "@/lib/player-profile";
import { firebaseConfigured } from "@/lib/firebase";
import { seasonWeekNumber, weekId } from "@/lib/weekly-season";
import type { Profile } from "@/lib/profile";
import SectionArt from "./SectionArt";

export default function MyDenominationRank({ profile }: { profile: Profile }) {
  const [standing, setStanding] = useState<{ rank: number; points: number } | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [weekly, setWeekly] = useState<{ rank: number; points: number; leading: boolean } | null>(null);
  const [endsAt, setEndsAt] = useState(0);
  const [now, setNow] = useState(0);
  const [view, setView] = useState<"weekly" | "all-time">("weekly");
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
  useEffect(() => {
    if (!firebaseConfigured) return;
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/weekly-leaderboard?church=" + encodeURIComponent(profile.denomKey), { cache: "no-store" });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (active) { setWeekly(data.churchStanding ?? null); setEndsAt(Date.parse(data.endsAt)); setNow(Date.now()); }
      } catch { if (active) { setWeekly(null); setEndsAt(0); } }
    };
    void load();
    const refresh = setInterval(load, 60_000);
    const clock = setInterval(() => setNow(Date.now()), 15_000);
    window.addEventListener("focus", load);
    return () => { active = false; clearInterval(refresh); clearInterval(clock); window.removeEventListener("focus", load); };
  }, [profile.denomKey]);
  const minutes = Math.max(0, Math.ceil((endsAt - now) / 60_000));
  const remaining = `${Math.floor(minutes / 1440)}d ${Math.floor(minutes % 1440 / 60)}h ${minutes % 60}m`;
  return <section className="standing-summary" aria-label="Church leaderboard standing">
    <SectionArt kind="standing" />
    <div className="standing-copy"><p className="standing-label">{view === "weekly" ? `Week ${seasonWeekNumber(weekId()) ?? 1} church standing` : "All-time church standing"}</p>
      <strong>{profile.denomName}</strong>
      <p>{view === "weekly" ? (!firebaseConfigured ? "Online rankings unavailable" : weekly ? `${weekly.points.toLocaleString()} weekly points` : "Play a scored round to join this week’s standings")
        : (!firebaseConfigured ? "Online rankings unavailable" : status === "loading" ? "Loading rank…" :
        status === "error" ? "Rank temporarily unavailable" : standing ? standing.points.toLocaleString() + " points" : "Play a round to earn a rank")}</p>
    </div>
    {view === "weekly" && weekly && <span className="standing-rank">#{weekly.rank.toLocaleString()}</span>}
    {view === "all-time" && standing && status === "ready" && <span className="standing-rank">#{standing.rank.toLocaleString()}</span>}
    {endsAt > now && <div className="weekly-race">
      <div><strong>{weekly?.leading ? "Leading this week!" : weekly ? `Weekly rank #${weekly.rank}` : "This week’s race"}</strong>
        <p>{weekly?.leading ? "Keep your church on top before the week ends."
          : weekly ? "Play to move your church up the standings." : "Play a scored round to join the weekly standings."}</p></div>
      <span className="race-clock" aria-label="Time left this week">{remaining} left</span>
    </div>}
    <div className="standing-actions">
      <button type="button" className="standing-leaderboard-link" onClick={() => setView(view === "weekly" ? "all-time" : "weekly")}>
        {view === "weekly" ? "See all-time standing" : "See this week’s standing"} <span aria-hidden>↗</span>
      </button>
      <Link href="/leaderboard" className="standing-leaderboard-link">View weekly leaderboard <span aria-hidden>↗</span></Link>
    </div>
  </section>;
}
