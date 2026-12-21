"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/BrandMark";
import GameStatsPanel from "@/components/GameStatsPanel";
import SocialGraphics from "@/components/SocialGraphics";
import QuestionManager from "@/components/QuestionManager";
import { COUNTRIES } from "@/lib/locations";
import type { Activity, ActivitySort, BoardEntry, Standings, StandingKey } from "@/lib/admin-firestore";

type Visitor = { id: string; firstSeen: string; day: string };
type Report = { total: number; todayCount: number; dayCount: number; played: number; dayPlayed: number; sessions: number; daySessions: number; plays: number; dayPlays: number; day: string; visitors: Visitor[]; nextPageToken: string };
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
    <header className="admin-topbar">
      <Link href="/" className="admin-brand"><BrandMark size={34} /><span>Church Friendlies</span></Link>
      <span className="admin-topbar-label">Administration</span>
    </header>
    {error && <p role="alert" className="admin-error">{error}</p>}
    {auth === "checking" && <p role="status">Checking session…</p>}
    {auth === "signedOut" && <form onSubmit={login} className="admin-panel admin-signin grid gap-3">
      <p className="admin-eyebrow">Administration</p>
      <h2 className="text-xl font-black">Admin sign in</h2>
      <p className="admin-note">Enter your administrator password to access the dashboard.</p>
      <label htmlFor="admin-password">Password</label>
      <input id="admin-password" type="password" autoComplete="current-password" required value={password}
        onChange={(e) => setPassword(e.target.value)} className="admin-input" />
      <button disabled={busy} className="admin-primary">Sign in</button>
    </form>}
    {auth === "signedIn" && <Dashboard onLogout={() => void logout()} />}
  </div>;
}

const sections = [
  { key: "stats", label: "Game stats", description: "Performance and trends", icon: "chart" },
  { key: "live", label: "Live activity", description: "Current battles and queue", icon: "pulse" },
  { key: "activities", label: "Activities", description: "Review game records", icon: "list" },
  { key: "leaderboard", label: "Leaderboard", description: "Church standings", icon: "trophy" },
  { key: "questions", label: "Question bank", description: "Manage quiz questions", icon: "list" },
  { key: "graphics", label: "Social graphics", description: "Create shareable stats", icon: "chart" },
  { key: "visitors", label: "Visitors", description: "Traffic and browser IDs", icon: "visitors" },
  { key: "players", label: "Players", description: "Player profiles", icon: "person" },
] as const;
type Section = typeof sections[number]["key"];

function SectionIcon({ name }: { name: typeof sections[number]["icon"] }) {
  const paths = {
    chart: "M4 19h16M7 15v-4m5 4V5m5 10V8",
    pulse: "M2 12h5l3-7 4 14 3-7h5",
    list: "M9 6h11M9 12h11M9 18h11M4 6h1m-1 6h1m-1 6h1",
    trophy: "M8 3h8v6a4 4 0 0 1-8 0V3Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 3h8m-6-3h4",
    visitors: "M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m2-15a4 4 0 0 1 0 8m2 1a5 5 0 0 1 3 5v1M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
    person: "M4 20v-2a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
  };
  return <svg aria-hidden width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [day, setDay] = useState(today);
  const [tab, setTab] = useState<Section>("stats");
  const [compactNav, setCompactNav] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 850px)");
    const update = () => setCompactNav(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [report, setReport] = useState<Report | null>(null);
  const [reportError, setReportError] = useState("");
  const [visitTokens, setVisitTokens] = useState([""]);
  const [visitPage, setVisitPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const visitToken = visitTokens[visitPage];
  useEffect(() => {
    if (tab !== "visitors") return;
    let active = true;
    const params = new URLSearchParams({ day, pageToken: visitToken });
    getJson<Report>(`/api/admin/visitors?${params}`).then((data) => {
      if (active) { setReport(data); setReportError(""); }
    }).catch((err) => { if (active) { setReport(null); setReportError(err.message); } });
    return () => { active = false; };
  }, [day, visitToken, refresh, tab]);
  function changeDay(value: string) {
    if (!value) return;
    setDay(value); setVisitTokens([""]); setVisitPage(0); setReport(null);
  }
  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null);
  return <>
    <div className="admin-heading admin-page-heading">
      <div><p className="admin-eyebrow">Control center</p><h2>Dashboard</h2><p className="admin-note">Monitor games, manage records and explore community activity.</p></div>
      <div className="flex flex-wrap gap-2">
        <button className="admin-button" onClick={() => setRefresh((v) => v + 1)}>Refresh</button>
        <button className="admin-button" onClick={onLogout}>Sign out</button>
      </div>
    </div>
    <div className="admin-workspace">
    <div className="admin-navigation" role="tablist" aria-label="Dashboard sections" aria-orientation={compactNav ? "horizontal" : "vertical"}>
      <p className="admin-eyebrow" aria-hidden>Workspace</p>
      {sections.map((section, index) => <button key={section.key} type="button" role="tab" id={`admin-tab-${section.key}`}
        aria-selected={tab === section.key} aria-controls="admin-tab-panel" tabIndex={tab === section.key ? 0 : -1}
        onKeyDown={e => {
          const previous = compactNav ? "ArrowLeft" : "ArrowUp";
          const next = compactNav ? "ArrowRight" : "ArrowDown";
          if (![previous, next, "Home", "End"].includes(e.key)) return;
          e.preventDefault();
          const target = e.key === "Home" ? 0 : e.key === "End" ? sections.length - 1
            : (index + (e.key === next ? 1 : -1) + sections.length) % sections.length;
          setTab(sections[target].key);
          document.getElementById(`admin-tab-${sections[target].key}`)?.focus();
        }}
        onClick={() => setTab(section.key)} className="admin-nav-item">
        <span className="admin-nav-icon"><SectionIcon name={section.icon} /></span>
        <span><strong>{section.label}</strong><small>{section.description}</small></span>
      </button>)}
    </div>
    <div className="admin-content" id="admin-tab-panel" role="tabpanel" aria-labelledby={`admin-tab-${tab}`} tabIndex={0}>
    {tab === "visitors" && <>
    <section aria-label="All-time visitor statistics" className="admin-panel grid gap-3">
      <h3 className="text-xl font-black">All-time audience</h3>
      <div className="admin-stats audience-stats">
      <Stat label="Unique visitors · browsers" value={report?.total} />
      <Stat label="Visitors who played · browsers" value={report?.played} />
      <Stat label="Visit sessions · since rollout" value={report?.sessions} />
      <Stat label="Completed plays · player results" value={report?.plays} />
      </div>
    </section>
    {reportError && <p role="alert" className="admin-error">{reportError}</p>}
    <p className="admin-note">Visitors are browser IDs, not verified people. Sessions are tracked per tab and restart after 30 minutes of inactivity or at UTC midnight. Visitor-to-play links and sessions are counted from this update onward. Completed plays exclude voided results and can include untracked browsers. Battle results count per player.</p>
    </>}
    {tab === "stats" && <GameStatsPanel refresh={refresh} />}
    {tab === "activities" && <ActivityTable refresh={refresh} />}
    {tab === "leaderboard" && <LeaderboardTable refresh={refresh} />}
    {tab === "graphics" && <SocialGraphics refresh={refresh} />}
    {tab === "questions" && <QuestionManager refresh={refresh} />}
    {tab === "visitors" && <section className="admin-panel grid gap-3">
      <h3 className="text-xl font-black">Visitors by day</h3>
      <label className="admin-filter">Date (UTC)
        <input type="date" className="admin-input" value={day} max={today()} onChange={(e) => changeDay(e.target.value)} />
      </label>
      <div className="admin-stats audience-stats">
        <Stat label="Unique visitors" value={report?.dayCount} />
        <Stat label="Visitors who played" value={report?.dayPlayed} />
        <Stat label="Visit sessions" value={report?.daySessions} />
        <Stat label="Completed plays" value={report?.dayPlays} />
      </div>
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
    {tab === "live" && <LivePanel refresh={refresh} />}
    {selectedVisitor && <Modal title="Visitor details" onClose={() => setSelectedVisitor(null)}>
      <dl className="admin-details"><dt>Browser ID</dt><dd className="break-all">{selectedVisitor.id}</dd>
        <dt>Day (UTC)</dt><dd>{selectedVisitor.day}</dd><dt>First visit that day</dt><dd>{formatDate(selectedVisitor.firstSeen)}</dd></dl>
    </Modal>}
    </div>
    </div>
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

const boardLabels: Record<StandingKey, string> = {
  all: "All time", solo: "Solo", battle: "Challenges", easy: "Beginner",
  medium: "Enthusiast", hard: "Theologian", expert: "Elder",
};
const boardKeys = Object.keys(boardLabels) as StandingKey[];

function LeaderboardTable({ refresh }: { refresh: number }) {
  const [country, setCountry] = useState("");
  const [boards, setBoards] = useState<Standings | null>(null);
  const [selectedBoard, setSelectedBoard] = useState<StandingKey>("all");
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<BoardEntry | null>(null);
  useEffect(() => {
    let active = true;
    getJson<Standings>(`/api/admin/leaderboard?country=${encodeURIComponent(country)}`)
      .then(data => { if (active) { setBoards(data); setError(""); } })
      .catch(e => { if (active) { setBoards(null); setError(e.message); } });
    return () => { active = false; };
  }, [country, refresh]);
  const entries = boards?.[selectedBoard] ?? [];
  const leadCounts = new Map<string, { name: string; count: number }>();
  if (boards) for (const key of boardKeys) for (const entry of boards[key].filter(e => e.rank === 1)) {
    const old = leadCounts.get(entry.key) ?? { name: entry.name, count: 0 };
    leadCounts.set(entry.key, { ...old, count: old.count + 1 });
  }
  const most = Math.max(0, ...Array.from(leadCounts.values(), v => v.count));
  const overallLeaders = Array.from(leadCounts.values()).filter(v => v.count === most);
  return <section className="admin-panel grid gap-4">
    <div className="admin-heading"><h3 className="text-xl font-black">Denomination standings</h3>
      <CountryFilter value={country} onChange={v => { setCountry(v); setBoards(null); setPage(0); }} />
    </div>
    <p className="admin-note">Leaders include ties. Mode and level standings use completed, non-voided games with recorded scoring data.</p>
    {error && <p role="alert" className="admin-error">{error}</p>}
    {!boards && !error && <p role="status">Loading standings…</p>}
    {boards && <>
      {most > 0 && <div className="rounded-xl bg-amber-50 p-3 text-amber-950">
        <p className="text-xs font-bold uppercase">Leading across standings</p>
        <strong>{overallLeaders.map(v => v.name).join(", ")}</strong>
        <p className="text-sm">First in {most} of {boardKeys.length} boards, including ties.</p>
       </div>}
      <div className="grid gap-2 sm:grid-cols-2">
        {boardKeys.map(key => {
          const leaders = boards[key].filter(e => e.rank === 1);
          return <button key={key} onClick={() => { setSelectedBoard(key); setPage(0); }}
            aria-pressed={key === selectedBoard}
            className={`rounded-xl border p-3 text-left ${key === selectedBoard ? "border-indigo-500 bg-indigo-50 text-indigo-950" : "border-slate-200"}`}>
            <span className="block text-xs font-bold uppercase">{boardLabels[key]} leader</span>
            <strong className="block">{leaders.length ? leaders.map(e => e.name).join(", ") : "No scores yet"}</strong>
            {leaders.length > 0 && <span className="text-xs">{leaders[0].points.toLocaleString()} points</span>}
          </button>;
        })}
      </div>
      <label className="admin-filter">Leaderboard
        <select className="admin-input" value={selectedBoard} onChange={e => { setSelectedBoard(e.target.value as StandingKey); setPage(0); }}>
          {boardKeys.map(key => <option key={key} value={key}>{boardLabels[key]}</option>)}
        </select>
      </label>
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Rank</th><th>Denomination</th><th>Points</th></tr></thead>
        <tbody>{entries.slice(page * 25, (page + 1) * 25).map(e => <tr key={e.key}>
          <td>#{e.rank}</td><td><button className="table-link" onClick={() => setSelected(e)}>{e.name}</button></td><td>{e.points.toLocaleString()}</td>
        </tr>)}</tbody>
      </table></div>
      {!entries.length && <p className="admin-note">No standings for this selection.</p>}
      <Pager page={page} hasNext={(page + 1) * 25 < entries.length} onPrev={() => setPage(p => p - 1)} onNext={() => setPage(p => p + 1)} />
    </>}
    {selected && <Modal title="Leaderboard details" onClose={() => setSelected(null)}>
      <dl className="admin-details"><dt>Denomination</dt><dd>{selected.name}</dd><dt>Rank</dt><dd>#{selected.rank}</dd>
        <dt>Points</dt><dd>{selected.points}</dd><dt>Board</dt><dd>{boardLabels[selectedBoard]}</dd></dl>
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


