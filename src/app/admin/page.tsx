"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import TopBar from "@/components/TopBar";
import GameStatsPanel from "@/components/GameStatsPanel";
import { COUNTRIES } from "@/lib/locations";
import type { Activity, ActivitySort, BoardEntry } from "@/lib/admin-firestore";

type Visitor = { id: string; firstSeen: string; day: string };
type Report = { total: number; todayCount: number; dayCount: number; day: string; visitors: Visitor[]; nextPageToken: string };
type Player = { uid: string; church: string; country: string; updatedAt: string };
type Live = { waiting: string[]; battles: { uid: string; points: number; done: boolean }[][] };
const today = () => new Date().toISOString().slice(0, 10);
const columns: { key: ActivitySort; label: string }[] = [
  { key: "createdAt", label: "Date" }, { key: "denomName", label: "Church" },
  { key: "country", label: "Country" }, { key: "mode", label: "Game" }, { key: "points", label: "Points" },
];
const formatDate = (value: string) => value ? new Date(value).toLocaleString() : "Unknown";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed.");
  return data as T;
}

export default function AdminPage() {
  const [auth, setAuth] = useState<"checking" | "signedOut" | "signedIn">("checking");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/admin/activities", { cache: "no-store" }).then((res) => {
      if (active) setAuth(res.status === 401 ? "signedOut" : "signedIn");
    }).catch(() => { if (active) { setAuth("signedOut"); setError("Could not connect to the admin service."); } });
    return () => { active = false; };
  }, []);
  async function login(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPassword(""); setAuth("signedIn");
    } catch (err) { setError(err instanceof Error ? err.message : "Sign in failed."); }
    finally { setBusy(false); }
  }
  async function logout() {
    try {
      const res = await fetch("/api/admin/session", { method: "DELETE" });
      if (!res.ok) throw new Error();
      setAuth("signedOut"); setError("");
    } catch { setError("Sign out failed. Try again."); }
  }
  return <div className="admin-shell">
    <TopBar title="Admin dashboard" />
    {error && <p role="alert" className="admin-error">{error}</p>}
    {auth === "checking" && <p role="status">Checking session…</p>}
    {auth === "signedOut" && <form onSubmit={login} className="admin-panel grid gap-3">
      <h2 className="text-xl font-black">Admin sign in</h2>
      <label htmlFor="admin-password">Password</label>
      <input id="admin-password" type="password" autoComplete="current-password" required value={password}
        onChange={(e) => setPassword(e.target.value)} className="admin-input" />
      <button disabled={busy} className="admin-primary">Sign in</button>
    </form>}
    {auth === "signedIn" && <Dashboard onLogout={() => void logout()} />}
  </div>;
}

function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [day, setDay] = useState(today);
  const [tab, setTab] = useState<"stats" | "activities" | "leaderboard" | "visitors" | "players">("stats");
  const [report, setReport] = useState<Report | null>(null);
  const [reportError, setReportError] = useState("");
  const [visitTokens, setVisitTokens] = useState([""]);
  const [visitPage, setVisitPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const visitToken = visitTokens[visitPage];
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ day, pageToken: visitToken });
    getJson<Report>(`/api/admin/visitors?${params}`).then((data) => {
      if (active) { setReport(data); setReportError(""); }
    }).catch((err) => { if (active) { setReport(null); setReportError(err.message); } });
    return () => { active = false; };
  }, [day, visitToken, refresh]);
  function changeDay(value: string) {
    if (!value) return;
    setDay(value); setVisitTokens([""]); setVisitPage(0); setReport(null);
  }
  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null);
  return <>
    <div className="admin-heading">
      <div><p className="admin-eyebrow">Overview</p><h2>Dashboard</h2></div>
      <div className="flex flex-wrap gap-2">
        <button className="admin-button" onClick={() => setRefresh((v) => v + 1)}>Refresh</button>
        <button className="admin-button" onClick={onLogout}>Sign out</button>
      </div>
    </div>
    <section aria-label="Visitor statistics" className="admin-stats">
      <Stat label="All-time visitors" value={report?.total} />
      <Stat label="Today (UTC)" value={report?.todayCount} />
      <Stat label="Selected day" value={report?.dayCount} />
    </section>
    {reportError && <p role="alert" className="admin-error">{reportError}</p>}
    <p className="admin-note">Visitors are unique browser IDs recorded since tracking began. Dates use UTC.</p>
    <div className="admin-tabs" role="tablist" aria-label="Dashboard sections">
      {(["stats", "activities", "leaderboard", "visitors", "players"] as const).map((name) =>
        <button key={name} role="tab" aria-selected={tab === name} onClick={() => setTab(name)}>
          {name === "stats" ? "Game stats" : name[0].toUpperCase() + name.slice(1)}
        </button>)}
    </div>
    {tab === "stats" && <GameStatsPanel refresh={refresh} />}
    {tab === "activities" && <ActivityTable refresh={refresh} />}
    {tab === "leaderboard" && <LeaderboardTable refresh={refresh} />}
    {tab === "visitors" && <section className="admin-panel grid gap-3">
      <h3 className="text-xl font-black">Visitors by day</h3>
      <label className="admin-filter">Date (UTC)
        <input type="date" className="admin-input" value={day} max={today()} onChange={(e) => changeDay(e.target.value)} />
      </label>
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Browser ID</th><th>First visit that day</th></tr></thead>
        <tbody>{report?.visitors.map((v) => <tr key={v.id} onClick={() => setSelectedVisitor(v)}>
          <td><button className="table-link" onClick={() => setSelectedVisitor(v)}>{v.id.slice(0, 12)}…</button></td>
          <td>{formatDate(v.firstSeen)}</td>
        </tr>)}</tbody>
      </table></div>
      {report?.visitors.length === 0 && <p className="admin-note">No visitors recorded for this day.</p>}
      <Pager page={visitPage} hasNext={Boolean(report?.nextPageToken)} onPrev={() => setVisitPage((p) => p - 1)}
        onNext={() => { if (report?.nextPageToken) { setVisitTokens((t) => [...t.slice(0, visitPage + 1), report.nextPageToken]); setVisitPage((p) => p + 1); } }} />
    </section>}
    {tab === "players" && <PlayerTable refresh={refresh} />}
    <LivePanel refresh={refresh} />
    {selectedVisitor && <Modal title="Visitor details" onClose={() => setSelectedVisitor(null)}>
      <dl className="admin-details"><dt>Browser ID</dt><dd className="break-all">{selectedVisitor.id}</dd>
        <dt>Day (UTC)</dt><dd>{selectedVisitor.day}</dd><dt>First visit that day</dt><dd>{formatDate(selectedVisitor.firstSeen)}</dd></dl>
    </Modal>}
  </>;
}

function Stat({ label, value }: { label: string; value?: number }) {
  return <div className="admin-stat"><p>{label}</p><strong>{value === undefined ? "—" : value.toLocaleString()}</strong></div>;
}

function Pager({ page, hasNext, onPrev, onNext }: { page: number; hasNext: boolean; onPrev: () => void; onNext: () => void }) {
  return <div className="admin-pager">
    <button className="admin-button" disabled={page === 0} onClick={onPrev}>Previous</button>
    <span>Page {page + 1}</span>
    <button className="admin-button" disabled={!hasNext} onClick={onNext}>Next</button>
  </div>;
}

function ActivityTable({ refresh }: { refresh: number }) {
  const [sort, setSort] = useState<ActivitySort>("createdAt");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const [filter, setFilter] = useState("");
  const [country, setCountry] = useState("");
  const [tokens, setTokens] = useState([""]);
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<Activity[]>([]);
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Activity | null>(null);
  const [loading, setLoading] = useState(true);
  const token = tokens[page];
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ sort, direction, filter, country, pageToken: token });
    getJson<{ activities: Activity[]; nextPageToken: string }>(`/api/admin/activities?${params}`).then((data) => {
      if (active) { setRows(data.activities); setNext(data.nextPageToken); setError(""); setLoading(false); }
    }).catch((err) => { if (active) { setError(err.message); setLoading(false); setRows([]); setNext(""); } });
    return () => { active = false; };
  }, [sort, direction, filter, country, token, refresh]);
  function reset() { setTokens([""]); setPage(0); setLoading(true); }
  function changeSort(key: ActivitySort) {
    setDirection(key === sort && direction === "desc" ? "asc" : "desc"); setSort(key); reset();
  }
  async function save(row: Activity) {
    const res = await fetch("/api/admin/activities", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(row),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Save failed.");
    setRows((old) => old.map((r) => r.id === row.id ? data : r)); setSelected(null);
  }
  return <section className="admin-panel grid gap-3">
    <div className="admin-heading"><h3 className="text-xl font-black">Player activities</h3>
      <div className="flex flex-wrap gap-3"><label className="admin-filter">Game filter
        <select className="admin-input" value={filter} onChange={(e) => { setFilter(e.target.value); reset(); }}>
          <option value="">All games</option><option value="solo">Solo</option><option value="battle">Battle</option>
          <option value="active">Active</option><option value="voided">Voided</option>
        </select>
      </label><CountryFilter value={country} onChange={(value) => { setCountry(value); reset(); }} /></div>
    </div>
    {error && <p role="alert" className="admin-error">{error}</p>}
    {loading && <p role="status">Loading activities…</p>}
    <div className="admin-table-wrap"><table className="admin-table">
      <thead><tr>{columns.map((c) => <th key={c.key} aria-sort={sort === c.key ? direction === "asc" ? "ascending" : "descending" : "none"}>
        <button onClick={() => changeSort(c.key)}>{c.label} {sort === c.key ? direction === "asc" ? "↑" : "↓" : "↕"}</button>
      </th>)}<th>Level</th><th>Status</th></tr></thead>
      <tbody>{!loading && rows.map((r) => <tr key={r.id} onClick={() => setSelected(r)}>
        <td><button className="table-link" onClick={() => setSelected(r)}>{formatDate(r.createdAt)}</button></td>
        <td>{r.denomName}</td><td>{r.country}</td><td>{r.mode}</td><td>{r.points}</td><td>{r.level ?? "Legacy"}</td><td>{r.voided ? "Voided" : "Active"}</td>
      </tr>)}</tbody>
    </table></div>
    {!loading && !error && rows.length === 0 && <p className="admin-note">No matching activities on this page.</p>}
    <Pager page={page} hasNext={Boolean(next) && !loading} onPrev={() => { setPage((p) => p - 1); setLoading(true); }}
      onNext={() => { setTokens((t) => [...t.slice(0, page + 1), next]); setPage((p) => p + 1); setLoading(true); }} />
    {selected && <ActivityModal key={selected.id} row={selected} onClose={() => setSelected(null)} onSave={save} />}
  </section>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close(); }, []);
  return <dialog ref={ref} className="admin-modal" onCancel={(e) => { e.preventDefault(); onClose(); }}>
    <div className="admin-heading"><h2 className="text-xl font-black">{title}</h2>
      <button className="admin-button" onClick={onClose} aria-label="Close dialog">Close</button></div>
    {children}
  </dialog>;
}

function CountryFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label className="admin-filter">Location
    <select className="admin-input" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">All countries</option><option value="Unknown">Unknown</option>
      {COUNTRIES.map((country) => <option key={country} value={country}>{country}</option>)}
    </select>
  </label>;
}

function LeaderboardTable({ refresh }: { refresh: number }) {
  const [country, setCountry] = useState("");
  const [entries, setEntries] = useState<BoardEntry[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [ascending, setAscending] = useState(false);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<BoardEntry | null>(null);
  useEffect(() => {
    let active = true;
    getJson<{ entries: BoardEntry[] }>(`/api/admin/leaderboard?country=${encodeURIComponent(country)}`)
      .then((data) => { if (active) { setEntries(data.entries); setError(""); setLoading(false); } })
      .catch((e) => { if (active) { setEntries([]); setError(e.message); setLoading(false); } });
    return () => { active = false; };
  }, [country, refresh]);
  const ordered = ascending ? [...entries].reverse() : entries;
  const visible = ordered.slice(page * 25, (page + 1) * 25);
  const leaders = entries.filter((e) => e.rank === 1);
  const lastPoints = entries.at(-1)?.points;
  const trailing = entries.filter((e) => e.points === lastPoints);
  function names(list: BoardEntry[]) {
    return list.length ? list.slice(0, 3).map((e) => e.name).join(", ") + (list.length > 3 ? ` + ${list.length - 3} tied` : "") : "No scores yet";
  }
  return <section className="admin-panel grid gap-3">
    <div className="admin-heading"><h3 className="text-xl font-black">Church leaderboard</h3>
      <CountryFilter value={country} onChange={(value) => { setCountry(value); setPage(0); setLoading(true); }} />
    </div>
    <p className="admin-note">Ranks use points from the current scoring system. Country rankings include active games recorded in that country.</p>
    {error && <p role="alert" className="admin-error">{error}</p>}
    {loading ? <p role="status">Loading leaderboard…</p> : <>
      <div className="board-summary">
        <div><p>Leading</p><strong>{names(leaders)}</strong>{leaders.length > 0 && <span>{leaders[0].points} points</span>}</div>
        <div><p>Last on board</p><strong>{names(trailing)}</strong>{trailing.length > 0 && <span>{lastPoints} points</span>}</div>
      </div>
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Rank</th><th>Church</th><th><button onClick={() => { setAscending(!ascending); setPage(0); }}>
          Points {ascending ? "↑" : "↓"}</button></th></tr></thead>
        <tbody>{visible.map((e) => <tr key={e.key} onClick={() => setSelected(e)}>
          <td>#{e.rank}</td><td><button className="table-link" onClick={() => setSelected(e)}>{e.name}</button></td><td>{e.points}</td>
        </tr>)}</tbody>
      </table></div>
      <Pager page={page} hasNext={(page + 1) * 25 < ordered.length} onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
    </>}
    {selected && <Modal title="Leaderboard details" onClose={() => setSelected(null)}>
      <dl className="admin-details"><dt>Church</dt><dd>{selected.name}</dd><dt>Rank</dt><dd>#{selected.rank}</dd>
        <dt>Points</dt><dd>{selected.points}</dd><dt>Location</dt><dd>{country || "All countries"}</dd></dl>
      <p className="admin-note">To correct points, edit the corresponding game in Activities.</p>
    </Modal>}
  </section>;
}

function ActivityModal({ row, onClose, onSave }: { row: Activity; onClose: () => void; onSave: (row: Activity) => Promise<void> }) {
  const [draft, setDraft] = useState(row);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <Modal title="Activity details" onClose={onClose}>
    <dl className="admin-details">
      <dt>Activity ID</dt><dd className="break-all">{row.id}</dd>
      <dt>Player ID</dt><dd className="break-all">{row.uid}</dd>
      <dt>Church</dt><dd>{row.denomName}</dd>
      <dt>Game</dt><dd>{row.mode}</dd>
      <dt>Played</dt><dd>{formatDate(row.createdAt)}</dd>
      <dt>Level</dt><dd>{row.level ?? "Legacy"}</dd>
      <dt>Score version</dt><dd>{row.scoringVersion}</dd>
    </dl>
    {!editing ? <button className="admin-primary" onClick={() => setEditing(true)}>Edit activity</button> :
      <form className="grid gap-3" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError("");
        try { await onSave(draft); } catch (err) { setError(err instanceof Error ? err.message : "Save failed."); }
        finally { setBusy(false); }
      }}>
        <label className="admin-filter">Country
          <select className="admin-input" value={draft.country} onChange={(e) => setDraft({ ...draft, country: e.target.value })}>
            <option>Unknown</option>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="admin-filter">Points
          <input className="admin-input" type="number" required min={0} max={row.scoringVersion === 5 ? 5 * (({ easy: 1, medium: 2, hard: 3, expert: 4 } as Record<string, number>)[row.level ?? "easy"] ?? 1) : row.scoringVersion === 4 ? 25 : row.scoringVersion >= 2 ? 5 : row.mode === "solo" ? 950 : 1050}
            value={draft.points} onChange={(e) => setDraft({ ...draft, points: Number(e.target.value) })} />
        </label>
        {row.mode === "battle" && <label><input type="checkbox" checked={draft.won} onChange={(e) => setDraft({ ...draft, won: e.target.checked })} /> Battle win</label>}
        <label><input type="checkbox" checked={draft.voided} onChange={(e) => setDraft({ ...draft, voided: e.target.checked })} /> Void game</label>
        <p className="admin-note">Saving updates the church’s leaderboard totals.</p>
        {error && <p role="alert" className="admin-error">{error}</p>}
        <div className="flex gap-2"><button disabled={busy} className="admin-primary">Save changes</button>
          <button type="button" className="admin-button" onClick={() => { setDraft(row); setEditing(false); setError(""); }}>Cancel</button></div>
      </form>}
  </Modal>;
}

function PlayerTable({ refresh }: { refresh: number }) {
  const [tokens, setTokens] = useState([""]);
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<Player[]>([]);
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Player | null>(null);
  const token = tokens[page];
  useEffect(() => {
    let active = true;
    getJson<{ players: Player[]; nextPageToken: string }>(`/api/admin/players?pageToken=${encodeURIComponent(token)}`)
      .then((d) => { if (active) { setRows(d.players); setNext(d.nextPageToken); setError(""); } })
      .catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [token, refresh]);
  return <section className="admin-panel grid gap-3"><h3 className="text-xl font-black">Player profiles</h3>
    {error && <p role="alert" className="admin-error">{error}</p>}
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Church</th><th>Country</th><th>Updated</th></tr></thead>
      <tbody>{rows.map((p) => <tr key={p.uid} onClick={() => setSelected(p)}>
        <td><button className="table-link" onClick={() => setSelected(p)}>{p.church}</button></td>
        <td>{p.country}</td><td>{formatDate(p.updatedAt)}</td></tr>)}</tbody></table></div>
    <Pager page={page} hasNext={Boolean(next)} onPrev={() => setPage((p) => p - 1)}
      onNext={() => { setTokens((t) => [...t.slice(0, page + 1), next]); setPage((p) => p + 1); }} />
    {selected && <Modal title="Player profile" onClose={() => setSelected(null)}><dl className="admin-details">
      <dt>Player ID</dt><dd className="break-all">{selected.uid}</dd><dt>Church</dt><dd>{selected.church}</dd>
      <dt>Country</dt><dd>{selected.country}</dd><dt>Updated</dt><dd>{formatDate(selected.updatedAt)}</dd>
    </dl></Modal>}
  </section>;
}

function LivePanel({ refresh }: { refresh: number }) {
  const [enabled, setEnabled] = useState(true);
  const [live, setLive] = useState<Live | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { setLive(await getJson<Live>("/api/admin/live")); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Live activity unavailable."); }
  }, []);
  useEffect(() => {
    if (!enabled) return;
    void Promise.resolve().then(load);
    const timer = setInterval(() => void load(), 15_000);
    return () => clearInterval(timer);
  }, [enabled, load, refresh]);
  return <section className="admin-panel grid gap-2">
    <div className="admin-heading"><h3 className="font-black">Live activity</h3>
      <button className="admin-button" onClick={() => setEnabled(!enabled)}>{enabled ? "Pause updates" : "Resume updates"}</button></div>
    {error && <p role="alert" className="admin-error">{error}</p>}
    <p className="admin-note">{enabled ? "Updates every 15 seconds." : "Updates paused."}</p>
    {live && <><p>{live.waiting.length} waiting · {live.battles.length} active battles</p>
      {live.waiting.map((uid) => <p key={uid} className="admin-note break-all">Waiting · {uid}</p>)}
      {live.battles.map((battle, i) => <div key={i} className="admin-note">
        {battle.map((p) => <p key={p.uid} className="break-all">{p.uid} · {p.points} points {p.done ? "· Finished" : ""}</p>)}
      </div>)}</>}
  </section>;
}

