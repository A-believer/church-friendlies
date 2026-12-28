"use client";

import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import FeatureBanner from "@/components/FeatureBanner";
import SectionArt from "@/components/SectionArt";
import { SupportCard } from "@/components/AppSupport";
import { seasonWeekNumber, weekId } from "@/lib/weekly-season";

type Church = { key: string; name: string; points: number };
type AllTimeEntry = Church & { rank: number };
type Board = { week: string; endsAt: string; churches: Church[] };

export default function LeaderboardPage() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [week, setWeek] = useState(() => weekId());
  const [view, setView] = useState<"all-time" | "current-week">("current-week");
  const [allTime, setAllTime] = useState<AllTimeEntry[] | null>(null);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(view === "all-time" ? "/api/weekly-leaderboard?view=all-time" : `/api/weekly-leaderboard?week=${week}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (active) {
          if (view === "all-time") setAllTime(data.entries);
          else setBoard(data);
          setError("");
        }
      } catch { if (active) setError("Leaderboard standings are temporarily unavailable."); }
    };
    void load();
    const timer = setInterval(load, 60_000);
    return () => { active = false; clearInterval(timer); };
  }, [refresh, view, week]);
  return <div className="grid gap-4">
    <TopBar title="Leaderboard" />
    <FeatureBanner kind="standing">
      <p className="feature-eyebrow">Church standings</p>
      <h2 className="text-2xl font-black">Leaderboard</h2>
      <p>Church standings start fresh at the end of every Saturday.</p>
    </FeatureBanner>
    <label className="admin-filter">Leaderboard period
      <select className="admin-input" value={view} onChange={e => { setBoard(null); setAllTime(null); setView(e.target.value as "all-time" | "current-week"); }}>
        <option value="all-time">All time</option>
        <option value="current-week">Week {seasonWeekNumber(week) ?? 1}</option>
      </select>
    </label>
    {error && <p role="alert" className="admin-error">{error} <button className="underline" onClick={() => setRefresh(n => n + 1)}>Retry</button></p>}
    {!(view === "all-time" ? allTime : board) && !error && <p role="status">Loading standings…</p>}
    {view === "all-time" && allTime && <section className="admin-panel grid gap-3">
      <div className="section-title"><SectionArt kind="standing" /><h3 className="text-xl font-black">All-time leaderboard</h3></div>
      {!allTime.length && <p>No church scores yet. Play a game to get started.</p>}
      {allTime.slice(0, 10).map(c => <div className="weekly-row" key={c.key}>
        <span className="weekly-rank">#{c.rank}</span><strong>{c.name}</strong>
        <span className="weekly-points">{c.points.toLocaleString()} pts</span>
      </div>)}
    </section>}
    {view === "current-week" && board && <>
      <section className="admin-panel grid gap-3">
        <div className="section-title"><SectionArt kind="standing" /><h3 className="text-xl font-black">Top 10 · Week {seasonWeekNumber(board.week) ?? 1}</h3></div>
        <p className="admin-note">This week ends {new Date(board.endsAt).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</p>
        {!board.churches.length && <p>No church scores yet. Play a game to get started.</p>}
        {board.churches.slice(0, 10).map(c => {
          const rank = board.churches.findIndex(x => x.points === c.points) + 1;
          return <div className="weekly-row" key={c.key}>
            <span className="weekly-rank">#{rank}</span><strong>{c.name}</strong>
            <span className="weekly-points">{c.points.toLocaleString()} pts</span>
          </div>;
        })}
      </section>
    </>}
    <SupportCard />
  </div>;
}
