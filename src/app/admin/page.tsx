"use client";

import { useCallback, useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import { COUNTRIES } from "@/lib/locations";
import type { Activity } from "@/lib/admin-firestore";

type Live = { waiting: string[]; battles: { uid: string; points: number; done: boolean }[][] };
type Player = { uid: string; church: string; country: string; updatedAt: string };

export default function AdminPage() {
  const [signedIn, setSignedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [rows, setRows] = useState<Activity[]>([]);
  const [activitiesLoaded, setActivitiesLoaded] = useState(false);
  const [next, setNext] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<Live | null>(null);
  const [liveError, setLiveError] = useState("");
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [playerNext, setPlayerNext] = useState("");
  async function loadPlayers(token = "") {
    try {
      const res = await fetch(`/api/admin/players${token ? `?pageToken=${encodeURIComponent(token)}` : ""}`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setPlayers((old) => token ? [...(old ?? []), ...data.players] : data.players);
      setPlayerNext(data.nextPageToken);
    } catch { setMessage("Could not load player profiles."); }
  }
  const load = useCallback(async (token = "") => {
    const res = await fetch(`/api/admin/activities${token ? `?pageToken=${encodeURIComponent(token)}` : ""}`, { cache: "no-store" });
    if (res.status === 401) { setSignedIn(false); setActivitiesLoaded(false); return; }
    const data = await res.json();
    setSignedIn(true);
    if (!res.ok) { setMessage(data.error || "Could not load activities."); setActivitiesLoaded(false); return; }
    setMessage("");
    setActivitiesLoaded(true);
    setRows((old) => token ? [...old, ...data.activities] : data.activities);
    setNext(data.nextPageToken);
  }, []);
  useEffect(() => {
    // The request resolves asynchronously after mounting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load().catch(() => setMessage("Could not connect to the admin service."));
  }, [load]);
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    const refresh = async () => {
      try {
        const res = await fetch("/api/admin/live", { cache: "no-store" });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (active) { setLive(data); setLiveError(""); }
      } catch { if (active) setLiveError("Live activity unavailable."); }
    };
    void refresh();
    const timer = setInterval(refresh, 15_000);
    return () => { active = false; clearInterval(timer); };
  }, [signedIn]);
  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMessage("");
    try {
      const res = await fetch("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const data = await res.json();
      if (!res.ok) { setMessage(data.error); return; }
      setPassword("");
      await load();
    } catch { setMessage("Could not connect to the admin service."); }
    finally { setBusy(false); }
  }
  async function logout() {
    try {
      const res = await fetch("/api/admin/session", { method: "DELETE" });
      if (!res.ok) throw new Error();
      setSignedIn(false); setRows([]); setActivitiesLoaded(false); setNext(""); setMessage(""); setLive(null); setPlayers(null); setPlayerNext("");
    } catch { setMessage("Could not sign out. Try again."); }
  }
  async function save(row: Activity) {
    const res = await fetch("/api/admin/activities", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(row),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    setRows((old) => old.map((r) => r.id === row.id ? data : r));
  }
  return (
    <div className="flex flex-col gap-4">
      <TopBar title="Admin dashboard" />
      {message && <p role="status" className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900">{message}</p>}
      {!signedIn ? (
        <form onSubmit={login} className="grid gap-3 rounded-3xl bg-white p-5 ring-1 ring-slate-200">
          <h2 className="text-xl font-bold text-slate-800">Admin sign in</h2>
          <label htmlFor="admin-password" className="text-sm font-bold text-slate-700">Password</label>
          <input id="admin-password" type="password" autoComplete="current-password" required value={password}
            onChange={(e) => setPassword(e.target.value)} className="rounded-xl border border-slate-200 bg-white p-3" />
          <button disabled={busy} className="rounded-xl bg-indigo-600 p-3 font-bold text-white disabled:opacity-50">Sign in</button>
        </form>
      ) : (
        <>
          <section className="grid gap-2 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <h2 className="font-extrabold text-slate-800">Player profiles</h2>
            <button onClick={() => void loadPlayers()} className="rounded-lg bg-slate-100 p-2 text-sm font-bold text-slate-700">
              {players ? "Refresh profiles" : "Show profiles"}
            </button>
            {players?.length === 0 && <p className="text-sm text-slate-500">No profiles found.</p>}
            {players?.map((p) => <div key={p.uid} className="border-b border-slate-200 py-1">
              <p className="text-sm font-bold text-slate-700">{p.church} · {p.country}</p>
              <p className="break-all text-xs text-slate-500">{p.uid}</p>
            </div>)}
            {playerNext && <button onClick={() => void loadPlayers(playerNext)} className="text-sm font-bold underline">More profiles</button>}
          </section>
          <section className="grid gap-2 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <h2 className="font-extrabold text-slate-800">Live activity</h2>
            <p className="text-xs text-slate-500">Refreshes every 15 seconds. Shows recent battles and waiting players.</p>
            {liveError && <p className="text-sm text-rose-500">{liveError}</p>}
            {live && <>
              <p className="text-sm font-bold text-slate-700">{live.waiting.length} waiting · {live.battles.length} recent battles</p>
              {live.waiting.map((id) => <p key={id} className="break-all text-xs text-slate-500">Waiting · {id}</p>)}
              {live.battles.map((players, i) => <div key={i} className="grid gap-1 rounded-lg bg-slate-100 p-2">
                {players.map((p) => <p key={p.uid} className="break-all text-xs text-slate-600">{p.uid} · {p.points} pts {p.done ? "· Finished" : ""}</p>)}
              </div>)}
            </>}
          </section>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-slate-800">Player activities</h2>
            <button onClick={logout} className="rounded-xl bg-slate-200 px-3 py-2 text-sm font-bold text-slate-700">Sign out</button>
          </div>
          <p className="text-sm text-slate-500">Anonymous player IDs identify games from the same browser. Editing or voiding a game adjusts its church’s leaderboard totals.</p>
          <button onClick={() => { setMessage(""); load().catch(() => setMessage("Refresh failed.")); }} className="rounded-xl bg-white p-3 font-bold text-slate-700 ring-1 ring-slate-200">Refresh activities</button>
          {activitiesLoaded && rows.length === 0 && <p className="text-slate-500">No completed games found.</p>}
          {rows.map((row) => <ActivityCard key={row.id} row={row} onSave={save} />)}
          {next && <button onClick={() => load(next).catch(() => setMessage("Could not load more activities."))} className="rounded-xl bg-indigo-600 p-3 font-bold text-white">Load more</button>}
        </>
      )}
    </div>
  );
}

function ActivityCard({ row, onSave }: { row: Activity; onSave: (row: Activity) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(row);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <article className="grid gap-2 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
      <h3 className="font-extrabold text-slate-800">{row.denomName}</h3>
      <p className="break-all text-xs text-slate-500">Player {row.uid}</p>
      <p className="text-sm text-slate-600">{row.mode} · {row.country} · {row.points} pts {row.won ? "· Win" : ""} {row.voided ? "· Voided" : ""}</p>
      <p className="text-xs text-slate-500">{row.createdAt ? new Date(row.createdAt).toLocaleString() : ""}</p>
      {editing ? (
        <form className="grid gap-2" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setError("");
          try { await onSave(draft); setEditing(false); }
          catch (err) { setError(err instanceof Error ? err.message : "Save failed."); }
          finally { setBusy(false); }
        }}>
          <label className="grid gap-1 text-sm font-bold">Country
            <select value={draft.country} onChange={(e) => setDraft({ ...draft, country: e.target.value })} className="rounded-lg border border-slate-200 bg-white p-2">
              <option>Unknown</option>
              {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-bold">Points
            <input type="number" min={0} max={row.scoringVersion === 2 ? 5 : row.mode === "solo" ? 950 : 1050} required value={draft.points}
              onChange={(e) => setDraft({ ...draft, points: Number(e.target.value) })} className="rounded-lg border border-slate-200 bg-white p-2" />
          </label>
          {row.mode === "battle" && <label className="flex gap-2 text-sm"><input type="checkbox" checked={draft.won} onChange={(e) => setDraft({ ...draft, won: e.target.checked })} /> Win</label>}
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={draft.voided} onChange={(e) => setDraft({ ...draft, voided: e.target.checked })} /> Void game</label>
          {error && <p role="alert" className="text-sm text-rose-500">{error}</p>}
          <div className="flex gap-2">
            <button disabled={busy} className="rounded-lg bg-indigo-600 px-3 py-2 font-bold text-white">Save</button>
            <button type="button" onClick={() => setEditing(false)} className="rounded-lg bg-slate-200 px-3 py-2 text-slate-700">Cancel</button>
          </div>
        </form>
      ) : <button onClick={() => { setDraft(row); setError(""); setEditing(true); }} className="justify-self-start rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700">Edit activity</button>}
    </article>
  );
}
