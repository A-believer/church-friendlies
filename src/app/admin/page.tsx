"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandMark from "@/components/BrandMark";
import { DonateButton } from "@/components/AppSupport";
import GameStatsPanel from "@/components/GameStatsPanel";
import SocialGraphics from "@/components/SocialGraphics";
import QuestionManager from "@/components/QuestionManager";
import QuestionReports from "@/components/QuestionReports";
import AdminProgression from "@/components/AdminProgression";
import AdminReferrals from "@/components/AdminReferrals";
import AdminWeeklyMonitor from "@/components/AdminWeeklyMonitor";
import AdminSupportStats from "@/components/AdminSupportStats";
import SectionArt from "@/components/SectionArt";
import { ActivityLog, CommunityInsights, LiveDetails, TableTotal, useTableInsight } from "@/components/AdminInsights";
import { COUNTRIES } from "@/lib/locations";
import { ADMIN_PAGE_SIZE } from "@/lib/admin-pagination";
import type { Activity, ActivitySort, BoardEntry, Standings, StandingKey } from "@/lib/admin-firestore";
import { WEEK_MS, weekId, weekStart } from "@/lib/weekly-season";

type Visitor = { id: string; firstSeen: string; day: string; played: boolean };
type Report = { total: number; todayCount: number; dayCount: number; played: number; dayPlayed: number; sessions: number; daySessions: number; plays: number; dayPlays: number; day: string; visitors: Visitor[]; nextPageToken: string };
type Player = { uid: string; name: string; church: string; country: string; updatedAt: string; xp: number; level: number; referrals: number };

const today = () => new Date().toISOString().slice(0, 10);
const columns: { key: ActivitySort; label: string }[] = [
  { key: "createdAt", label: "Date" }, { key: "denomName", label: "Church" },
  { key: "country", label: "Country" }, { key: "mode", label: "Game" }, { key: "points", label: "Points" },
];
const formatDate = (value: string) => value ? new Date(value).toLocaleString() : "Unknown";

function useDebouncedSearch(value: string) {
  const [query, setQuery] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(value.trim()), 300);
    return () => clearTimeout(timer);
  }, [value]);
  return query;
}

function TableSearch({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return <label className="admin-filter">Search
    <input className="admin-input" type="search" value={value} placeholder={placeholder} maxLength={100} onChange={e => onChange(e.target.value)} />
  </label>;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed.");
  return data as T;
}

async function pageTokens<T extends { nextPageToken: string }>(known: string[], target: number,
  load: (token: string) => Promise<T>) {
  const result = [...known];
  let cursor = "";
  while (result.length <= target) {
    const previous = result.at(-1);
    if (previous === undefined) return result;
    const page = await load(previous);
    if (!page.nextPageToken) break;
    cursor = page.nextPageToken;
    result.push(cursor);
  }
  return result;
}

export default function AdminPage({ sectionKey = "overview" }: { sectionKey?: string }) {
  const [auth, setAuth] = useState<"checking" | "signedOut" | "signedIn">("checking");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { cache: "no-store" }).then((res) => {
      if (active) {
        setAuth(res.ok ? "signedIn" : "signedOut");
        if (!res.ok && res.status !== 401) setError("Could not check the admin session.");
      }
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
      <DonateButton />
    </header>
    {error && <p role="alert" className="admin-error">{error}</p>}
    {auth === "checking" && <p role="status">Checking session…</p>}
    {auth === "signedOut" && <form onSubmit={login} className="admin-panel admin-signin grid gap-3">
      <SectionArt kind="admin" className="admin-signin-art" />
      <p className="admin-eyebrow">Administration</p>
      <h2 className="text-xl font-black">Admin sign in</h2>
      <p className="admin-note">Enter your administrator password to access the dashboard.</p>
      <label htmlFor="admin-password">Password</label>
      <input id="admin-password" type="password" autoComplete="current-password" required value={password}
        onChange={(e) => setPassword(e.target.value)} className="admin-input" />
      <button disabled={busy} className="admin-primary">Sign in</button>
    </form>}
    {auth === "signedIn" && <Dashboard sectionKey={sectionKey} onLogout={() => void logout()} />}
  </div>;
}

const sections = [
  { key: "overview", label: "Overview", description: "Key dashboard metrics", icon: "chart" },
  { key: "stats", label: "Game stats", description: "Performance and trends", icon: "chart" },
  { key: "live", label: "Live activity", description: "Current battles and queue", icon: "pulse" },
  { key: "logs", label: "Activity log", description: "Recent platform events", icon: "list" },
  { key: "activities", label: "Activities", description: "Review game records", icon: "list" },
  { key: "leaderboard", label: "Leaderboard", description: "Church standings", icon: "trophy" },
  { key: "weekly", label: "Weekly monitor", description: "Cycles and player leaders", icon: "pulse" },
  { key: "questions", label: "Question bank", description: "Manage quiz questions", icon: "list" },
  { key: "graphics", label: "Social graphics", description: "Create shareable stats", icon: "chart" },
  { key: "visitors", label: "Visitors", description: "Traffic and browser IDs", icon: "visitors" },
  { key: "players", label: "Players", description: "Player profiles", icon: "person" },
  { key: "progression", label: "XP & referrals", description: "Levels and rewards", icon: "trophy" },
  { key: "referrals", label: "Referral controls", description: "Manage links and rewards", icon: "person" },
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

function Dashboard({ sectionKey, onLogout }: { sectionKey: string; onLogout: () => void }) {
  const router = useRouter();
  const [day, setDay] = useState(today);
  const tab = (sections.some(section => section.key === sectionKey) ? sectionKey : "overview") as Section;
  const [collapsed, setCollapsed] = useState(false);
  function navigate(section: Section) {
    router.push(section === "overview" ? "/admin" : `/admin/${section}`);
  }
  const [report, setReport] = useState<Report | null>(null);
  const [reportError, setReportError] = useState("");
  const [visitTokens, setVisitTokens] = useState([""]);
  const [visitPage, setVisitPage] = useState(0);
  const [visitSearch, setVisitSearch] = useState("");
  const [visitPlayed, setVisitPlayed] = useState("");
  const visitQuery = useDebouncedSearch(visitSearch);
  const [refresh, setRefresh] = useState(0);
  const visitToken = visitTokens[visitPage];
  const visitKey = JSON.stringify([day, visitToken, visitQuery, visitPlayed, refresh]);
  const [loadedVisitKey, setLoadedVisitKey] = useState("");
  useEffect(() => {
    if (tab !== "visitors") return;
    let active = true;
    const params = new URLSearchParams({ day, pageToken: visitToken, search: visitQuery, played: visitPlayed });
    getJson<Report>(`/api/admin/visitors?${params}`).then((data) => {
      if (active) { setReport(data); setReportError(""); setLoadedVisitKey(visitKey); }
    }).catch((err) => { if (active) { setReport(null); setReportError(err.message); setLoadedVisitKey(visitKey); } });
    return () => { active = false; };
  }, [day, visitToken, refresh, tab, visitQuery, visitPlayed, visitKey]);
  function resetVisits() { setVisitTokens([""]); setVisitPage(0); }
  function changeDay(value: string) {
    if (!value) return;
    setDay(value); setVisitTokens([""]); setVisitPage(0); setReport(null);
  }
  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null);
  return <>
    <div className="admin-heading admin-page-heading">
      <div className="admin-heading-copy"><SectionArt kind="admin" /><div><p className="admin-eyebrow">Control center</p><h2>Dashboard</h2><p className="admin-note">Monitor games, manage records and explore community activity.</p></div></div>
      <div className="flex flex-wrap gap-2">
        <button className="admin-button" onClick={() => setRefresh((v) => v + 1)}>Refresh</button>
        <button className="admin-button" onClick={onLogout}>Sign out</button>
      </div>
    </div>
    <div className={`admin-workspace ${collapsed ? "nav-collapsed" : ""}`}>
    <nav className="admin-navigation" aria-label="Admin pages">
      <button className="admin-collapse admin-button" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? "»" : "« Workspace"}</button>
      {sections.map((section) => <Link key={section.key} href={section.key === "overview" ? "/admin" : `/admin/${section.key}`} data-section={section.key} id={`admin-tab-${section.key}`}
        aria-current={tab === section.key ? "page" : undefined}
        className={`admin-nav-item ${tab === section.key ? "is-active" : ""}`} title={section.label} aria-label={section.label}>
        <span className="admin-nav-icon"><SectionIcon name={section.icon} /></span>
        <span><strong>{section.label}</strong><small>{section.description}</small></span>
      </Link>)}
    </nav>
    <div className="admin-content" id="admin-tab-panel" aria-label={`${sections.find(section => section.key === tab)?.label ?? "Overview"} page`}>
    {tab === "overview" && <>
      <AdminSupportStats refresh={refresh} />
      <CommunityInsights refresh={refresh} onLive={() => navigate("live")} onLog={() => navigate("logs")} />
    </>}
    {tab === "logs" && <ActivityLog refresh={refresh} />}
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
    <p className="admin-note">Visitors are browser IDs, not verified people. Sessions are tracked per tab and restart after 30 minutes of inactivity or at the end of the reporting day. Visitor-to-play links and sessions are counted from this update onward. Completed plays exclude voided results and can include untracked browsers. Battle results count per player.</p>
    </>}
    {tab === "stats" && <GameStatsPanel refresh={refresh} />}
    {tab === "activities" && <ActivityTable refresh={refresh} />}
    {tab === "leaderboard" && <LeaderboardTable refresh={refresh} />}
    {tab === "weekly" && <AdminWeeklyMonitor refresh={refresh} />}
    {tab === "graphics" && <SocialGraphics refresh={refresh} />}
    {tab === "questions" && <><QuestionManager refresh={refresh} /><QuestionReports /></>}
    {tab === "visitors" && <section className="admin-panel grid gap-3">
      <h3 className="text-xl font-black">Visitors by day</h3>
      <label className="admin-filter">Date
        <input type="date" className="admin-input" value={day} max={today()} onChange={(e) => changeDay(e.target.value)} />
      </label>
      <div className="admin-stats audience-stats">
        <Stat label="Unique visitors" value={report?.dayCount} />
        <Stat label="Visitors who played" value={report?.dayPlayed} />
        <Stat label="Visit sessions" value={report?.daySessions} />
        <Stat label="Completed plays" value={report?.dayPlays} />
      </div>
      <div className="admin-table-filters">
        <TableSearch value={visitSearch} placeholder="Browser ID" onChange={v => { setVisitSearch(v); resetVisits(); }} />
        <label className="admin-filter">Play status
          <select className="admin-input" value={visitPlayed} onChange={e => { setVisitPlayed(e.target.value); resetVisits(); setReport(null); }}>
            <option value="">All visitors</option><option value="played">Played</option><option value="not-played">No tracked play</option>
          </select>
        </label>
      </div>
      {loadedVisitKey !== visitKey && <p className="admin-loading" role="status">Loading visitors…</p>}
      <div className="admin-table-wrap"><table className="admin-table">
        <caption className="admin-table-total">All visitors on selected day · {report?.dayCount.toLocaleString() ?? "—"}</caption>
        <thead><tr><th>Browser ID</th><th>First visit that day</th><th>Play status</th></tr></thead>
        <tbody>{loadedVisitKey === visitKey && report?.visitors.map((v) => <tr key={v.id} onClick={() => setSelectedVisitor(v)}>
          <td><button className="table-link" onClick={() => setSelectedVisitor(v)}>{v.id.slice(0, 12)}…</button></td>
          <td>{formatDate(v.firstSeen)}</td>
          <td>{v.played ? "Played" : "No tracked play"}</td>
        </tr>)}</tbody>
      </table></div>
      {report?.nextPageToken && report.visitors.length < ADMIN_PAGE_SIZE
        ? <p className="admin-note">More records may match on the next page.</p>
        : report?.visitors.length === 0 && <p className="admin-note">No visitors match these filters.</p>}
      <Pager page={visitPage} hasNext={Boolean(report?.nextPageToken) && visitSearch.trim() === visitQuery && loadedVisitKey === visitKey}
        onJump={p => { if (p < visitTokens.length) { setVisitPage(p); setReport(null); return; }
          void pageTokens(visitTokens, p, token => getJson<Report>(`/api/admin/visitors?${new URLSearchParams({ day, pageToken: token, search: visitQuery, played: visitPlayed })}`))
            .then(nextTokens => { if (nextTokens.length > p) { setVisitTokens(nextTokens); setVisitPage(p); setReport(null); } })
            .catch(err => setReportError(err instanceof Error ? err.message : "Could not load visitors.")); }}
        onPrev={() => { setVisitPage((p) => p - 1); setReport(null); }}
        onNext={() => { if (report?.nextPageToken) { setVisitTokens((t) => [...t.slice(0, visitPage + 1), report.nextPageToken]); setVisitPage((p) => p + 1); setReport(null); } }} />
    </section>}
    {tab === "players" && <PlayerTable refresh={refresh} />}
    {tab === "progression" && <AdminProgression refresh={refresh} />}
    {tab === "referrals" && <AdminReferrals refresh={refresh} />}
    {tab === "live" && <LiveDetails refresh={refresh} />}
    {selectedVisitor && <Modal title="Visitor details" onClose={() => setSelectedVisitor(null)}>
      <dl className="admin-details"><dt>Browser ID</dt><dd className="break-all">{selectedVisitor.id}</dd>
        <dt>Day</dt><dd>{selectedVisitor.day}</dd><dt>First visit that day</dt><dd>{formatDate(selectedVisitor.firstSeen)}</dd>
        <dt>Play status</dt><dd>{selectedVisitor.played ? "Played" : "No tracked play"}</dd></dl>
    </Modal>}
    </div>
    </div>
  </>;
}

function Stat({ label, value }: { label: string; value?: number }) {
  return <div className="admin-stat"><p>{label}</p><strong>{value === undefined ? "—" : value.toLocaleString()}</strong></div>;
}

function Pager({ page, hasNext, onPrev, onNext, onJump }: { page: number; hasNext: boolean; onPrev: () => void; onNext: () => void; onJump: (page: number) => void }) {
  return <div className="admin-pager">
    <button className="admin-button" disabled={page === 0} onClick={onPrev}>Previous</button>
    <label>Page <input key={page} aria-label="Page number" className="admin-page-number" type="number" min="1" defaultValue={page + 1}
      onKeyDown={e => { if (e.key === "Enter") { const value = Number(e.currentTarget.value); if (Number.isInteger(value) && value > 0) onJump(value - 1); } }} />
      <button className="admin-button" onClick={e => { const input = e.currentTarget.parentElement?.querySelector("input"); const value = Number(input?.value); if (Number.isInteger(value) && value > 0) onJump(value - 1); }}>Go</button> · {ADMIN_PAGE_SIZE} per page</label>
    <button className="admin-button" disabled={!hasNext} onClick={onNext}>Next</button>
  </div>;
}

function ActivityTable({ refresh }: { refresh: number }) {
  const [sort, setSort] = useState<ActivitySort>("createdAt");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState("");
  const [level, setLevel] = useState("");
  const [search, setSearch] = useState("");
  const query = useDebouncedSearch(search);
  const [country, setCountry] = useState("");
  const insight = useTableInsight("activities", { search: query, country, filter, status, level }, refresh);
  const [tokens, setTokens] = useState([""]);
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<Activity[]>([]);
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Activity | null>(null);
  const [loading, setLoading] = useState(true);
  const token = tokens[page];
  const requestKey = JSON.stringify([sort, direction, filter, country, status, level, query, token, refresh]);
  const [loadedKey, setLoadedKey] = useState("");
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ sort, direction, filter, country, status, level, search: query, pageToken: token });
    getJson<{ activities: Activity[]; nextPageToken: string }>(`/api/admin/activities?${params}`).then((data) => {
      if (active) { setRows(data.activities); setNext(data.nextPageToken); setError(""); setLoading(false); setLoadedKey(requestKey); }
    }).catch((err) => { if (active) { setError(err.message); setLoading(false); setRows([]); setNext(""); setLoadedKey(requestKey); } });
    return () => { active = false; };
  }, [sort, direction, filter, country, status, level, query, token, refresh, requestKey]);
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
    <div><h3 className="text-xl font-black">Player activities</h3><p className="admin-note">Completed results · select a date to review or edit a record.</p></div>
      <div className="admin-table-filters">
      <TableSearch value={search} placeholder="Church, country or player ID" onChange={v => { setSearch(v); setTokens([""]); setPage(0); }} />
      <label className="admin-filter">Game
        <select className="admin-input" value={filter} onChange={(e) => { setFilter(e.target.value); reset(); }}>
          <option value="">All games</option>{insight.data?.modes.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
      </label>
      <label className="admin-filter">Status
        <select className="admin-input" value={status} onChange={e => { setStatus(e.target.value); reset(); }}>
          <option value="">All statuses</option>{insight.data?.statuses.map(v => <option key={v} value={v}>{v === "active" ? "Valid result" : "Voided"}</option>)}
        </select>
      </label>
      <label className="admin-filter">Level
        <select className="admin-input" value={level} onChange={e => { setLevel(e.target.value); reset(); }}>
          <option value="">All levels</option>{insight.data?.levels.map(v => <option key={v} value={v}>{{ easy: "Beginner", medium: "Enthusiast", apologist: "Apologist", hard: "Theologian", expert: "Elder", legacy: "Legacy" }[v] ?? v}</option>)}
        </select>
      </label>
      <CountryFilter value={country} countries={insight.data?.countries ?? []} onChange={(value) => { setCountry(value); reset(); }} />
      </div>
    {error && <p role="alert" className="admin-error">{error}</p>}
    {insight.error && <p role="alert" className="admin-error">{insight.error}</p>}
    {(loading || loadedKey !== requestKey) && <p className="admin-loading" role="status">Loading activities…</p>}
    <TableTotal total={insight.data?.total} matching={insight.data?.matching} />
    <div className="admin-table-wrap"><table className="admin-table">
      <thead><tr>{columns.map((c) => <th key={c.key} aria-sort={sort === c.key ? direction === "asc" ? "ascending" : "descending" : "none"}>
        <button onClick={() => changeSort(c.key)}>{c.label} {sort === c.key ? direction === "asc" ? "↑" : "↓" : "↕"}</button>
      </th>)}<th>Level</th><th>Status</th></tr></thead>
      <tbody>{!loading && loadedKey === requestKey && rows.map((r) => <tr key={r.id} onClick={() => setSelected(r)}>
        <td><button className="table-link" onClick={() => setSelected(r)}>{formatDate(r.createdAt)}</button></td>
        <td>{r.denomName}</td><td>{r.country || "Unknown"}</td><td>{r.mode}</td><td>{r.points}</td><td>{r.level ?? "Legacy"}</td><td>{r.voided ? "Voided" : "Valid"}</td>
      </tr>)}</tbody>
    </table></div>
    {!loading && !error && rows.length === 0 && <p className="admin-note">No matching activities on this page.</p>}
    {!loading && next && rows.length < ADMIN_PAGE_SIZE && <p className="admin-note">More records may match on the next page.</p>}
    <Pager page={page} hasNext={Boolean(next) && !loading && loadedKey === requestKey && search.trim() === query} onJump={p => { if (p < tokens.length) { setPage(p); setLoading(true); return; }
      void pageTokens(tokens, p, token => { const params = new URLSearchParams({ sort, direction, filter, country, status, level, search: query, pageToken: token }); return getJson<{ activities: Activity[]; nextPageToken: string }>(`/api/admin/activities?${params}`); })
        .then(nextTokens => { if (nextTokens.length > p) { setTokens(nextTokens); setPage(p); setLoading(true); } }).catch(err => setError(err instanceof Error ? err.message : "Could not load activities.")); }} onPrev={() => { setPage((p) => p - 1); setLoading(true); }}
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

function CountryFilter({ value, onChange, countries }: { value: string; onChange: (value: string) => void; countries: string[] }) {
  return <label className="admin-filter">Location
    <select className="admin-input" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">All countries</option>
      {countries.map((country) => <option key={country} value={country}>{country}</option>)}
    </select>
  </label>;
}

const boardLabels: Record<StandingKey, string> = {
  all: "All time", solo: "Solo", battle: "Challenges", easy: "Beginner",
  medium: "Enthusiast", apologist: "Apologist", hard: "Theologian", expert: "Elder",
};
const boardKeys = Object.keys(boardLabels) as StandingKey[];

function LeaderboardTable({ refresh }: { refresh: number }) {
  const [country, setCountry] = useState("");
  const [selectedWeek, setSelectedWeek] = useState("");
  const weeks = Array.from({ length: Math.max(1, Math.floor((weekStart() - Date.parse("2026-12-20T00:00:00Z")) / WEEK_MS) + 1) }, (_, i) =>
    weekId(weekStart() - i * WEEK_MS));
  const insight = useTableInsight("activities", {}, refresh);
  const [boardEntries, setBoardEntries] = useState<BoardEntry[] | null>(null);
  const [comparison, setComparison] = useState<{ key: string; data: Standings } | null>(null);
  const comparisonKey = JSON.stringify([country, refresh]);
  const boards = comparison?.key === comparisonKey ? comparison.data : null;
  const [selectedBoard, setSelectedBoard] = useState<StandingKey>("all");
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<BoardEntry | null>(null);
  useEffect(() => {
    let active = true;
    getJson<{ entries: BoardEntry[] }>(`/api/admin/leaderboard?country=${encodeURIComponent(selectedWeek ? "" : country)}&board=${selectedBoard}${selectedWeek ? `&week=${selectedWeek}` : ""}`)
      .then(data => { if (active) { setBoardEntries(data.entries); setError(""); } })
      .catch(e => { if (active) { setBoardEntries(null); setError(e.message); } });
    return () => { active = false; };
  }, [country, refresh, selectedBoard, selectedWeek]);
  const entries = (boardEntries ?? []).filter(e =>
    !search.trim() || `${e.name} ${e.key}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const leaders = boardEntries?.filter(e => e.rank === 1) ?? [];
  const leadCounts = new Map<string, { name: string; count: number }>();
  if (boards) for (const key of boardKeys) for (const entry of boards[key].filter(e => e.rank === 1)) {
    const old = leadCounts.get(entry.key) ?? { name: entry.name, count: 0 };
    leadCounts.set(entry.key, { ...old, count: old.count + 1 });
  }
  const most = Math.max(0, ...Array.from(leadCounts.values(), v => v.count));
  const overallLeaders = Array.from(leadCounts.values()).filter(v => v.count === most);
  return <section className="admin-panel grid gap-4">
    <div className="admin-heading"><h3 className="text-xl font-black">Denomination standings</h3>
      <div className="flex flex-wrap gap-3">
        <label className="admin-filter">Week starting Sunday
          <select className="admin-input" value={selectedWeek} onChange={e => { setSelectedWeek(e.target.value); setBoardEntries(null); setPage(0); }}>
            <option value="">All time</option>
            {weeks.map((week, i) => <option value={week} key={week}>{week} · {i === 0 ? "In progress" : "Completed"}</option>)}
          </select>
        </label>
        {!selectedWeek && <CountryFilter value={country} countries={insight.data?.countries ?? []} onChange={v => { setCountry(v); setBoardEntries(null); setPage(0); }} />}
      </div>
    </div>
    <p className="admin-note">{selectedWeek ? "Weekly standings use completed, eligible games recorded between Sunday and the next Sunday." : "Leaders include ties. Mode and level standings use completed, non-voided games with recorded scoring data."}</p>
    {!selectedWeek && <label className="admin-filter">Leaderboard
      <select className="admin-input" value={selectedBoard} onChange={e => { setSelectedBoard(e.target.value as StandingKey); setBoardEntries(null); setError(""); setPage(0); }}>
        {boardKeys.filter(key => key === "all" || (key === "solo" || key === "battle"
          ? insight.data?.modes.includes(key) : insight.data?.levels.includes(key))).map(key => <option key={key} value={key}>{boardLabels[key]}</option>)}
      </select>
    </label>}
    {error && <p role="alert" className="admin-error">{error}</p>}
    {!boardEntries && !error && <p className="admin-loading" role="status">Loading standings…</p>}
    {boardEntries && <>
      {!selectedWeek && !boards && <button className="admin-button" onClick={async () => {
        try { setComparison({ key: comparisonKey, data: await getJson<Standings>(`/api/admin/leaderboard?country=${encodeURIComponent(country)}`) }); }
        catch (e) { setError(e instanceof Error ? e.message : "Could not load standings."); }
      }}>Compare leaders across boards</button>}
      {!selectedWeek && most > 0 && <div className="rounded-xl bg-amber-50 p-3 text-amber-950">
        <p className="text-xs font-bold uppercase">Leading across standings</p>
        <strong>{overallLeaders.map(v => v.name).join(", ")}</strong>
        <p className="text-sm">First in {most} of {boardKeys.length} boards, including ties.</p>
       </div>}
      <div className="overview-leader">
        <div><p className="admin-eyebrow">{selectedWeek ? `${selectedWeek} weekly leader` : `${boardLabels[selectedBoard]} leader`}</p>
          <strong>{leaders.length ? leaders.map(e => e.name).join(", ") : "No scores yet"}</strong>
          {leaders.length > 0 && <p className="admin-note">{leaders[0].points.toLocaleString()} points</p>}</div>
      </div>
      <div className="admin-table-filters">
      <TableSearch value={search} placeholder="Denomination name" onChange={v => { setSearch(v); setPage(0); }} />
      </div>
      <TableTotal total={boardEntries.length} matching={entries.length} />
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>Rank</th><th>Denomination</th><th>Points</th></tr></thead>
        <tbody>{entries.slice(page * ADMIN_PAGE_SIZE, (page + 1) * ADMIN_PAGE_SIZE).map(e => <tr key={e.key}>
          <td>#{e.rank}</td><td><button className="table-link" onClick={() => setSelected(e)}>{e.name}</button></td><td>{e.points.toLocaleString()}</td>
        </tr>)}</tbody>
      </table></div>
      {!entries.length && <p className="admin-note">{search ? "No denominations match this search." : "No standings for this selection."}</p>}
      <Pager page={page} hasNext={(page + 1) * ADMIN_PAGE_SIZE < entries.length} onJump={p => setPage(Math.max(0, Math.min(p, Math.ceil(entries.length / ADMIN_PAGE_SIZE) - 1)))} onPrev={() => setPage(p => p - 1)} onNext={() => setPage(p => p + 1)} />
    </>}
    {selected && <Modal title="Leaderboard details" onClose={() => setSelected(null)}>
      <dl className="admin-details"><dt>Denomination</dt><dd>{selected.name}</dd><dt>Rank</dt><dd>#{selected.rank}</dd>
        <dt>Points</dt><dd>{selected.points}</dd><dt>Board</dt><dd>{selectedWeek ? `${selectedWeek} weekly` : boardLabels[selectedBoard]}</dd></dl>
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
          <input className="admin-input" type="number" required min={0} max={row.scoringVersion >= 6 ? 5 * (({ easy: 1, medium: 2, apologist: 3, hard: 4, expert: 5 } as Record<string, number>)[row.level ?? "easy"] ?? 1) : row.scoringVersion === 5 ? 5 * (({ easy: 1, medium: 2, hard: 3, expert: 4 } as Record<string, number>)[row.level ?? "easy"] ?? 1) : row.scoringVersion === 4 ? 25 : row.scoringVersion >= 2 ? 5 : row.mode === "solo" ? 950 : 1050}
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
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");
  const query = useDebouncedSearch(search);
  const insight = useTableInsight("players", { search: query, country }, refresh);
  const [selected, setSelected] = useState<Player | null>(null);
  const token = tokens[page];
  const requestKey = JSON.stringify([token, query, country, refresh]);
  const [loadedKey, setLoadedKey] = useState("");
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ pageToken: token, search: query, country });
    getJson<{ players: Player[]; nextPageToken: string }>(`/api/admin/players?${params}`)
      .then((d) => { if (active) { setRows(d.players); setNext(d.nextPageToken); setError(""); setLoadedKey(requestKey); } })
      .catch((e) => { if (active) { setError(e.message); setRows([]); setNext(""); setLoadedKey(requestKey); } });
    return () => { active = false; };
  }, [token, refresh, query, country, requestKey]);
  function reset() { setTokens([""]); setPage(0); }
  return <section className="admin-panel grid gap-3"><h3 className="text-xl font-black">Player profiles</h3>
      <p className="admin-note">Recently updated profiles. Select a church to view player details.</p>
    <div className="admin-table-filters">
      <TableSearch value={search} placeholder="Name, church, country or ID" onChange={v => { setSearch(v); reset(); }} />
      <CountryFilter value={country} countries={insight.data?.countries ?? []} onChange={v => { setCountry(v); reset(); }} />
    </div>
    {error && <p role="alert" className="admin-error">{error}</p>}
    {insight.error && <p role="alert" className="admin-error">{insight.error}</p>}
      <TableTotal total={insight.data?.total} matching={insight.data?.matching} />
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Player</th><th>Church</th><th>Country</th><th>Level</th><th>XP</th><th>Referrals</th></tr></thead>
      <tbody>{loadedKey === requestKey && rows.map((p) => <tr key={p.uid} onClick={() => setSelected(p)}>
        <td>{p.name || "Anonymous"}</td>
        <td><button className="table-link" onClick={() => setSelected(p)}>{p.church}</button></td>
          <td>{p.country}</td><td>{p.level}</td><td>{p.xp?.toLocaleString() ?? "—"}</td><td>{p.referrals ?? "—"}</td></tr>)}</tbody></table></div>
    {loadedKey !== requestKey && <p className="admin-loading" role="status">Loading profiles…</p>}
    {loadedKey === requestKey && !error && !rows.length && <p className="admin-note">No matching profiles loaded.</p>}
    {loadedKey === requestKey && next && rows.length < ADMIN_PAGE_SIZE && <p className="admin-note">More records may match on the next page.</p>}
    <Pager page={page} hasNext={Boolean(next) && loadedKey === requestKey && search.trim() === query} onJump={p => { if (p < tokens.length) { setPage(p); setRows([]); setNext(""); return; }
      void pageTokens(tokens, p, token => { const params = new URLSearchParams({ pageToken: token, search: query, country }); return getJson<{ players: Player[]; nextPageToken: string }>(`/api/admin/players?${params}`); })
        .then(nextTokens => { if (nextTokens.length > p) { setTokens(nextTokens); setPage(p); setRows([]); setNext(""); } }).catch(err => setError(err instanceof Error ? err.message : "Could not load profiles.")); }} onPrev={() => { setPage((p) => p - 1); setRows([]); setNext(""); }}
      onNext={() => { setTokens((t) => [...t.slice(0, page + 1), next]); setPage((p) => p + 1); setRows([]); setNext(""); }} />
    {selected && <Modal title="Player profile" onClose={() => setSelected(null)}><dl className="admin-details">
      <dt>Player ID</dt><dd className="break-all">{selected.uid}</dd><dt>Name</dt><dd>{selected.name || "Anonymous"}</dd><dt>Church</dt><dd>{selected.church}</dd>
        <dt>Country</dt><dd>{selected.country}</dd><dt>Level</dt><dd>{selected.level}</dd>
        <dt>XP</dt><dd>{selected.xp?.toLocaleString() ?? "—"}</dd><dt>Successful referrals</dt><dd>{selected.referrals ?? "—"}</dd>
        <dt>Updated</dt><dd>{formatDate(selected.updatedAt)}</dd>
    </dl></Modal>}
  </section>;
}

