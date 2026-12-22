"use client";
import { useEffect, useState } from "react";
import { TableTotal } from "@/components/AdminInsights";

type Report = { updatedAt: string; periods: { key: string; label: string; players: number; results: number }[];
  daily: { day: string; solo: number; battle: number; players: number }[] };
export default function GameStatsPanel({ refresh }: { refresh: number }) {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("all");
  const [day, setDay] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/insights?kind=periods", { cache: "no-store", signal: controller.signal })
      .then(async res => { const body = await res.json(); if (!res.ok) throw new Error(body.error); return body as Report; })
      .then(setReport).catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [refresh]);
  const current = report?.periods.find(p => p.key === period);
  const rows = [...(report?.daily ?? [])].reverse().filter(d => !day || d.day === day);
  return <section className="admin-panel grid gap-4">
    <div className="admin-heading"><h3 className="text-xl font-black">Game participation</h3>
      <label className="admin-filter">Time period<select className="admin-input" value={period} onChange={e => setPeriod(e.target.value)}>
        {[["all","All time"],["day","Today (UTC)"],["week","Last 7 days"],["month","Last 30 days"]].map(([k,v]) => <option key={k} value={k}>{v}</option>)}
      </select></label></div>
    {error && <p role="alert" className="admin-error">{error}</p>}
    <div className="admin-stats audience-stats">
      <div className="admin-stat"><p>Unique players with completed games</p><strong>{current?.players.toLocaleString() ?? "—"}</strong></div>
      <div className="admin-stat"><p>Completed player results</p><strong>{current?.results.toLocaleString() ?? "—"}</strong></div>
    </div>
    <p className="admin-note">Counts exclude voided results. Each battle contributes one result per player. Players are distinct account IDs within the selected period. The last 7 and 30 days are rolling windows.</p>
    <div className="admin-heading"><h4 className="font-black">Daily results · last 7 UTC dates</h4>
      <label className="admin-filter">Date<select className="admin-input" value={day} onChange={e => setDay(e.target.value)}>
        <option value="">All dates</option>{report?.daily.map(d => <option key={d.day}>{d.day}</option>)}
      </select></label></div>
    <TableTotal total={report?.daily.length} matching={report ? rows.length : undefined} />
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>UTC date</th><th>Solo results</th><th>Battle results</th><th>Unique players</th></tr></thead>
      <tbody>{rows.map(d => <tr key={d.day}><td>{d.day}</td><td>{d.solo}</td><td>{d.battle}</td><td>{d.players}</td></tr>)}</tbody></table></div>
    {report && <p className="admin-note">Updated {new Date(report.updatedAt).toLocaleString()} · Refresh from the dashboard header.</p>}
  </section>;
}
