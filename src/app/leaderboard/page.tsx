"use client";

import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import FeatureBanner from "@/components/FeatureBanner";
import SectionArt from "@/components/SectionArt";
import { SupportCard } from "@/components/AppSupport";
import { WEEK_MS, weekId, weekStart } from "@/lib/weekly-season";

type Church = { key: string; name: string; points: number };
type Board = { week: string; endsAt: string; churches: Church[]; previous: { week: string; leaders: Church[] } };

export default function LeaderboardPage() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [week, setWeek] = useState(() => weekId());
  const weeks = Array.from({ length: Math.max(1, Math.floor((weekStart() - Date.parse("2026-12-20T00:00:00Z")) / WEEK_MS) + 1) }, (_, i) =>
    weekId(weekStart() - i * WEEK_MS));
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/weekly-leaderboard?week=${week}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (active) { setBoard(data); setError(""); }
      } catch { if (active) setError("Weekly standings are temporarily unavailable."); }
    };
    void load();
    const timer = setInterval(load, 60_000);
    return () => { active = false; clearInterval(timer); };
  }, [refresh, week]);
  return <div className="grid gap-4">
    <TopBar title="Weekly leaderboard" />
    <FeatureBanner kind="standing">
      <p className="feature-eyebrow">Church standings</p>
      <h2 className="text-2xl font-black">Weekly leaderboard</h2>
      <p>Church standings start fresh at the end of every Saturday.</p>
    </FeatureBanner>
    <label className="admin-filter">Week starting Sunday
      <select className="admin-input" value={week} onChange={e => { setBoard(null); setWeek(e.target.value); }}>
        {weeks.map((item, index) => <option value={item} key={item}>{item} · {index === 0 ? "In progress" : "Completed"}</option>)}
      </select>
    </label>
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
        <div className="section-title"><SectionArt kind="standing" /><h3 className="text-xl font-black">Top 10 · week of {board.week}</h3></div>
        <p className="admin-note">{board.week === weekId() ? "Week ends" : "Week ended"} {new Date(board.endsAt).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</p>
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
