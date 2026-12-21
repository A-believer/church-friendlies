"use client";

import { useEffect, useState } from "react";
import type { GameReport } from "@/lib/game-stats";
import { ADMIN_PAGE_SIZE } from "@/lib/admin-pagination";

export default function GameStatsPanel({ refresh }: { refresh: number }) {
  const [report, setReport] = useState<GameReport | null>(null);
  const [error, setError] = useState("");
  const [auto, setAuto] = useState(true);
  const [pausedForQuota, setPausedForQuota] = useState(false);
  const [reload, setReload] = useState(0);
  const [dateFilter, setDateFilter] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let rateLimited = false;
    async function load() {
      try {
        const res = await fetch("/api/admin/game-stats", { cache: "no-store", signal: controller.signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load game stats.");
        if (!controller.signal.aborted) { setReport(data); setError(""); setPausedForQuota(false); }
      } catch (err) {
        if (!controller.signal.aborted) {
          const message = err instanceof Error ? err.message : "Could not load game stats.";
          rateLimited = /rate.limit|quota/i.test(message);
          setPausedForQuota(rateLimited);
          setError(message);
        }
      } finally {
        if (auto && !rateLimited && !controller.signal.aborted) timer = setTimeout(load, 60_000);
      }
    }
    void load();
    return () => { controller.abort(); if (timer) clearTimeout(timer); };
  }, [auto, refresh, reload]);

  const last = report?.days.at(-1);
  const solo = report?.days.reduce((n, d) => n + d.solo, 0) ?? 0;
  const battle = report?.days.reduce((n, d) => n + d.battle, 0) ?? 0;
  const max = Math.max(1, ...(report?.days.map((d) => d.solo + d.battle) ?? []));
  return <section className="admin-panel grid gap-4" aria-labelledby="game-stats-title">
    <div className="admin-heading">
      <div><p className="admin-eyebrow">Monitoring</p><h3 id="game-stats-title" className="text-xl font-black">Game stats</h3></div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="admin-note flex items-center gap-2"><input type="checkbox" checked={auto && !pausedForQuota} onChange={(e) => { setAuto(e.target.checked); setReload(n => n + 1); }} /> Auto-refresh</label>
        <button className="admin-button" onClick={() => setReload((n) => n + 1)}>Refresh stats</button>
      </div>
    </div>
    <p className="admin-note">Completed player results, excluding voided games. Battle results are counted per player. Dates use UTC.</p>
    {error && <p role="alert" className="admin-error">{error}{report ? " Showing the last successful update." : ""}</p>}
    {!report && !error && <p role="status">Loading game stats…</p>}
    {report && <>
      {report.partial && <p role="alert" className="admin-error">The last seven days exceed the 3,000-result limit. The trend and recent metrics include only the newest 3,000 results.</p>}
      <div className="admin-stats game-stat-cards">
        <div className="admin-stat"><p>Results today</p><strong>{((last?.solo ?? 0) + (last?.battle ?? 0)).toLocaleString()}</strong></div>
        <div className="admin-stat"><p>Active players · 7 days</p><strong>{report.activePlayers.toLocaleString()}</strong></div>
        <div className="admin-stat"><p>Average correct · 7 days</p><strong>{report.averageScore === null ? "—" : `${report.averageScore.toFixed(1)}/5`}</strong></div>
        <div className="admin-stat"><p>Results all time</p><strong>{report.allTime.toLocaleString()}</strong></div>
      </div>
      <section className="grid gap-2">
        <h4 className="font-black">Difficulty breakdown · 7 days</h4>
        <div className="grid grid-cols-2 gap-2">
          {report.levels.map((l, i) => <div key={l.level} className="admin-stat">
            <p>{["Beginner", "Enthusiast", "Theologian", "Elder"][i]} · {i + 1} pt</p>
            <strong>{l.games.toLocaleString()} games</strong>
            <p>{l.averagePoints === null ? "No scores" : `${l.averagePoints.toFixed(1)} avg points`}</p>
          </div>)}
        </div>
        <p className="admin-note">Historical games retain their original points. Games without a level are excluded here.</p>
      </section>
      <div>
        <div className="admin-heading"><h4 className="font-black">Daily results</h4>
          <div className="chart-legend"><span><i className="legend-solo" /> Solo</span><span><i className="legend-battle" /> Battle</span></div>
        </div>
        <div className="game-chart">
          {report.days.map((d) => <div key={d.day} className="game-chart-row">
            <span>{d.day.slice(5)}</span>
            <div className="game-chart-track" aria-hidden>
              <span className="chart-solo" style={{ width: `${d.solo / max * 100}%` }} />
              <span className="chart-battle" style={{ width: `${d.battle / max * 100}%` }} />
            </div>
            <span className="game-chart-count">{d.solo + d.battle}</span>
          </div>)}
        </div>
      </div>
      <div className="admin-heading"><h4 className="font-black">Daily results table</h4>
        <label className="admin-filter">Filter date (UTC)
          <input type="date" className="admin-input" value={dateFilter} onChange={e => setDateFilter(e.target.value)} />
        </label>
        {dateFilter && <button className="admin-button" onClick={() => setDateFilter("")}>Clear date</button>}
      </div>
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Date</th><th>Solo</th><th>Battle</th><th>Players</th><th>Avg / 5</th></tr></thead>
        <tbody>{[...report.days].reverse().filter(d => !dateFilter || d.day === dateFilter).slice(0, ADMIN_PAGE_SIZE).map((d) => <tr key={d.day}>
          <td>{d.day}</td><td>{d.solo}</td><td>{d.battle}</td><td>{d.players}</td>
          <td>{d.averageScore === null ? "—" : d.averageScore.toFixed(1)}</td>
        </tr>)}</tbody>
      </table></div>
      {dateFilter && !report.days.some(d => d.day === dateFilter) && <p className="admin-note">No results for this date in the seven-day report.</p>}
      <p className="admin-note">Last 7 days · {solo.toLocaleString()} solo · {battle.toLocaleString()} battle. Averages show correct answers out of five, normalized for level points. Players are unique anonymous player IDs.</p>
      <p className="admin-note">Updated {new Date(report.updatedAt).toLocaleString()}. {auto ? "Refreshes every 60 seconds." : "Auto-refresh paused."}</p>
    </>}
  </section>;
}
