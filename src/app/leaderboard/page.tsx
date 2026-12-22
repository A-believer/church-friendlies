"use client";

import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import FeatureBanner from "@/components/FeatureBanner";
import SectionArt from "@/components/SectionArt";
import { SupportCard } from "@/components/AppSupport";

type Church = { key: string; name: string; points: number };
type Board = { week: string; endsAt: string; churches: Church[]; previous: { week: string; leaders: Church[] } };

export default function LeaderboardPage() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/weekly-leaderboard", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (active) { setBoard(data); setError(""); }
      } catch { if (active) setError("Weekly standings are temporarily unavailable."); }
    };
    void load();
    const timer = setInterval(load, 60_000);
    return () => { active = false; clearInterval(timer); };
  }, [refresh]);
  return <div className="grid gap-4">
    <TopBar title="Weekly leaderboard" />
    <FeatureBanner kind="standing">
      <p className="feature-eyebrow">Church standings</p>
      <h2 className="text-2xl font-black">Weekly leaderboard</h2>
      <p>Church standings start fresh at the end of every Saturday.</p>
    </FeatureBanner>
    {error && <p role="alert" className="admin-error">{error} <button className="underline" onClick={() => setRefresh(n => n + 1)}>Retry</button></p>}
    {!board && !error && <p role="status">Loading standings…</p>}
    {board && <>
      {board.previous.leaders.length > 0 && <section className="standing-summary">
        <SectionArt kind="standing" />
        <div className="standing-copy"><p className="standing-label">Last week’s leader</p>
          <strong>{board.previous.leaders.map(c => c.name).join(", ")}</strong>
          {board.previous.leaders.length > 0 && <p>{board.previous.leaders[0].points.toLocaleString()} points · Week of {board.previous.week}</p>}
        </div>
      </section>}
      <section className="admin-panel grid gap-3">
        <div className="section-title"><SectionArt kind="standing" /><h3 className="text-xl font-black">Top 10 this week</h3></div>
        <p className="admin-note">Next reset {new Date(board.endsAt).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</p>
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
