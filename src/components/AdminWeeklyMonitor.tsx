"use client";

import { useEffect, useState } from "react";
import type { WeeklyReport } from "@/lib/weekly-leaderboard";
import { seasonWeekNumber, weekId, weekStart, WEEK_MS } from "@/lib/weekly-season";
import type { SeasonPlayer } from "@/lib/weekly-season";
import { ADMIN_PAGE_SIZE } from "@/lib/admin-pagination";

export default function AdminWeeklyMonitor({ refresh }: { refresh: number }) {
  const [week, setWeek] = useState(() => weekId());
  const [data, setData] = useState<{ report: WeeklyReport; names: Record<string, string> } | null>(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/admin/weekly-leaderboard?week=${week}`, { cache: "no-store" });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error);
        if (active) { setData(result); setError(""); }
      } catch { if (active) { setData(null); setError("Could not load weekly monitoring."); } }
    };
    void load();
    const timer = setInterval(load, 60_000);
    return () => { active = false; clearInterval(timer); };
  }, [week, refresh]);
  const firstWeek = Date.parse("2026-12-20T00:00:00Z");
  const weeks = Array.from({ length: Math.max(1, Math.floor((weekStart() - firstWeek) / WEEK_MS) + 1) }, (_, i) => weekId(weekStart() - i * WEEK_MS));
  const player = (p: SeasonPlayer | null) => p ? `${data?.names[p.uid] ?? p.uid} · ${p.points} pts · ${p.wins} wins · ${p.games} games · ${p.xp} XP` : "No player yet";
  const report = data?.report;
  return <section className="admin-panel grid gap-4">
    <div className="admin-heading">
      <div><p className="admin-eyebrow">Weekly competition</p><h3 className="text-xl font-black">Leaderboard monitor</h3></div>
      <label className="admin-filter">Competition week
        <select className="admin-input" value={week} onChange={e => { setData(null); setPage(0); setWeek(e.target.value); }}>
          {weeks.map((w, i) => <option value={w} key={w}>Week {seasonWeekNumber(w) ?? weeks.length - i} · {i === 0 ? "In progress" : "Completed"}</option>)}
        </select>
      </label>
    </div>
    {error && <p className="admin-error" role="alert">{error}</p>}
    {!report && !error && <p className="admin-loading" role="status">Loading weekly results…</p>}
    {report && <>
      <p className="admin-note">{report.finalized ? "Finalized weekly results" : "Live standings · refreshes every minute"} · Resets at the end of Saturday</p>
      <div className="admin-stats audience-stats">
        {[
          ["Games", report.metrics.games], ["Battle entries", report.metrics.battles],
          ["Players", report.metrics.players], ["Shared-church deductions", report.metrics.deductions],
          ["Penalized entries", report.metrics.penalizedGames],
        ].map(([label, value]) => <div className="weekly-metric" key={label}><span>{label}</span><strong>{Number(value).toLocaleString()}</strong></div>)}
      </div>
      <div className="overview-leader">
        <div><p className="admin-eyebrow">Leading denomination</p>
          <strong>{report.churches.filter(c => c.points === report.churches[0]?.points).map(c => c.name).join(", ") || "No scores yet"}</strong>
        </div>
      </div>
      <section className="grid gap-3" aria-label="Game mode leaders">
        <h4 className="text-lg font-black">Best players by game mode</h4>
        <div className="weekly-mode-grid">
          {([
            ["daily", "Daily challenge"], ["solo", "Solo Walk"], ["battle", "Church Battle"],
          ] as const).map(([mode, label]) => {
            const best = report.modes[mode];
            return <div className="weekly-metric" key={mode}>
              <span>{label}</span>
              <strong>{best ? data?.names[best.uid] ?? best.uid : "No player yet"}</strong>
              {best && <p className="admin-note">{player(best)}</p>}
            </div>;
          })}
        </div>
      </section>
      <div className="overview-leader">
        <div><p className="admin-eyebrow">Best player overall</p>
          <strong>{report.overall ? data?.names[report.overall.uid] ?? report.overall.uid : "No player yet"}</strong>
          <p className="admin-note">{player(report.overall)}</p>
        </div>
      </div>
      <p className="admin-note">Player ranking uses church points, wins, games played and earned game XP, in that order. Exact ties are resolved by player ID.</p>
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Denomination</th><th>Points</th><th>Games</th><th>Best player</th></tr></thead>
        <tbody>{report.churches.slice(page * ADMIN_PAGE_SIZE, (page + 1) * ADMIN_PAGE_SIZE).map(c => <tr key={c.key}><td>{c.name}</td><td>{c.points}</td><td>{c.games}</td><td>{player(c.best)}</td></tr>)}</tbody>
      </table></div>
      <div className="flex flex-wrap items-center gap-2" aria-label="Weekly leaderboard pagination">
        <button className="admin-button" disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>Previous</button>
        <span className="admin-note">Page {page + 1} of {Math.max(1, Math.ceil(report.churches.length / ADMIN_PAGE_SIZE))}</span>
        <button className="admin-button" disabled={(page + 1) * ADMIN_PAGE_SIZE >= report.churches.length} onClick={() => setPage(p => p + 1)}>Next</button>
      </div>
    </>}
  </section>;
}
