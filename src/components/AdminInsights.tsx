"use client";
import { useEffect, useState } from "react";
import type { FeedEvent } from "@/lib/admin-live-feed";

export type TableInsight = { total: number; matching: number; countries: string[]; modes: string[]; levels: string[]; statuses: string[] };
type Periods = { updatedAt: string; periods: { key: string; label: string; players: number; results: number }[] };
type Person = { name: string; denomination: string };
type LiveFeed = { updatedAt: string; games: (Person & { id: string; mode: string; level: string; score: number; questionsAnswered: number })[];
  waiting: (Person & { id: string })[]; battles: { id: string; at: string; players: Person[] }[]; events: FeedEvent[] };
async function read<T>(url: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { cache: "no-store", signal });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not load dashboard data.");
  return data as T;
}
export function useTableInsight(kind: "players" | "activities", params: Record<string,string>, refresh: number) {
  const key = new URLSearchParams({ kind, ...params }).toString();
  const [state, setState] = useState<{ key: string; data: TableInsight } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    read<TableInsight>(`/api/admin/insights?${key}`, controller.signal)
      .then(data => { if (!controller.signal.aborted) { setState({ key, data }); setError(""); } })
      .catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [key, refresh]);
  return { data: state?.key === key ? state.data : null, error };
}
export function TableTotal({ total, matching }: { total?: number; matching?: number }) {
  return <p className="admin-table-total">{total === undefined ? "Entry count loading…" :
    <><strong>{matching?.toLocaleString() ?? total.toLocaleString()}</strong> matching entries · {total.toLocaleString()} total entries</>}</p>;
}
export function useLiveFeed(refresh: number) {
  const [feed, setFeed] = useState<LiveFeed | null>(null);
  const [error, setError] = useState("");
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function load() {
      if (busy) return;
      busy = true;
      try { const data = await read<LiveFeed>("/api/admin/insights?kind=live", controller.signal);
        if (!controller.signal.aborted) { setFeed(data); setError(""); }
      } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Live data unavailable."); }
      finally { busy = false; }
    }
    void load();
    const timer = enabled ? setInterval(() => { if (!document.hidden) void load(); }, 15_000) : undefined;
    return () => { controller.abort(); if (timer) clearInterval(timer); };
  }, [refresh, enabled]);
  return { feed, error, enabled, setEnabled };
}
export function LiveDetails({ refresh }: { refresh: number }) {
  const { feed, error, enabled, setEnabled } = useLiveFeed(refresh);
  return <section className="admin-panel grid gap-4">
    <div className="admin-heading"><h3 className="text-xl font-black">Live activity</h3>
      <button className="admin-button" onClick={() => setEnabled(!enabled)}>{enabled ? "Pause updates" : "Resume updates"}</button></div>
    <p className="admin-note">{enabled ? "Refreshes every 15 seconds while this tab is visible." : "Updates paused."} Active rounds are tracked after the latest update and expire after their activity window. The view includes up to 100 rounds and queue entries, and 50 recent matches.</p>
    {error && <p role="alert" className="admin-error">{error}</p>}
    {feed && <>
      <div className="admin-stats audience-stats">
        <div className="admin-stat"><p>Active player rounds</p><strong>{feed.games.length}</strong></div>
        <div className="admin-stat"><p>Waiting in matchmaking</p><strong>{feed.waiting.length}</strong></div>
        <div className="admin-stat"><p>Recent battles not finished</p><strong>{feed.battles.length}</strong></div>
      </div>
      <h4 className="font-black">Active rounds</h4>
      {!feed.games.length && <p className="admin-note">No active tracked rounds.</p>}
      {feed.games.map(g => <div className="overview-leader" key={g.id}><div><strong>{g.name}</strong><p>{g.denomination}</p>
        <p className="admin-note">{g.mode} · {g.level} · {g.questionsAnswered}/5 answered</p></div><b>{g.score} points</b></div>)}
      <h4 className="font-black">Waiting for a battle</h4>
      {!feed.waiting.length && <p className="admin-note">No players waiting.</p>}
      {feed.waiting.map(p => <div className="overview-leader" key={p.id}><strong>{p.name}</strong><span>{p.denomination}</span></div>)}
      <h4 className="font-black">Battles in progress</h4>
      {!feed.battles.length && <p className="admin-note">No recent unfinished battles.</p>}
      {feed.battles.map(b => <div className="overview-leader" key={b.id}><div>
        {b.players.map((p,i) => <p key={i}><strong>{p.name}</strong> · {p.denomination}</p>)}
        <small className="admin-note">Matched {new Date(b.at).toLocaleString()}</small>
      </div></div>)}
    </>}
  </section>;
}
export function ActivityLog({ refresh, compact = false, onOpen }: { refresh: number; compact?: boolean; onOpen?: () => void }) {
  const { feed, error, enabled, setEnabled } = useLiveFeed(refresh);
  return <section className="admin-panel grid gap-3">
    <div className="admin-heading"><h3 className="text-xl font-black">Platform activity log</h3>
      {compact ? <button className="admin-button" onClick={onOpen}>Open activity log</button> :
        <button className="admin-button" onClick={() => setEnabled(!enabled)}>{enabled ? "Pause updates" : "Resume updates"}</button>}</div>
    <p className="admin-note">Recent game starts and completions, battle matches, visits, player profile changes, Scripture Trails progress, and active party room activity. Refreshes every 15 seconds while visible.</p>
    {error && <p role="alert" className="admin-error">{error}</p>}
    {!feed && !error && <p className="admin-loading" role="status">Loading activity…</p>}
    <div className="overview-list">{feed?.events.slice(0, compact ? 5 : 60).map(e => <div key={e.id}>
      <span><strong>{e.type} · {e.name}</strong><small>{e.denomination} · {e.detail}</small></span>
      <time className="admin-note">{new Date(e.at).toLocaleString()}</time>
    </div>)}</div>
    {feed?.events.length === 0 && <p className="admin-note">No recorded events.</p>}
  </section>;
}
export function CommunityInsights({ refresh, onLive, onLog }: { refresh: number; onLive: () => void; onLog: () => void }) {
  const [periods, setPeriods] = useState<Periods | null>(null);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("all");
  useEffect(() => {
    const controller = new AbortController();
    read<Periods>("/api/admin/insights?kind=periods", controller.signal).then(setPeriods)
      .catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [refresh]);
  const current = periods?.periods.find(p => p.key === period);
  return <>
    <section className="admin-panel grid gap-4">
      <div className="admin-heading"><div><p className="admin-eyebrow">Community</p><h3 className="text-xl font-black">Player participation</h3></div>
        <label className="admin-filter">Time period<select className="admin-input" value={period} onChange={e => setPeriod(e.target.value)}>
          {([["all","All time"],["day","Today"],["week","Last 7 days"],["month","Last 30 days"]]).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
        </select></label></div>
      {error && <p role="alert" className="admin-error">{error}</p>}
      <div className="admin-stats audience-stats">
        <div className="admin-stat"><p>Unique players who completed a game</p><strong>{current?.players.toLocaleString() ?? "—"}</strong></div>
        <div className="admin-stat"><p>Completed player results</p><strong>{current?.results.toLocaleString() ?? "—"}</strong></div>
      </div>
      <p className="admin-note">Players are distinct account IDs with a non-voided solo or battle result in the selected period. Battle results count once per player. Accounts can differ across devices.</p>
      <button className="admin-button justify-self-start" onClick={onLive}>View active games</button>
    </section>
    <ActivityLog refresh={refresh} compact onOpen={onLog} />
  </>;
}
