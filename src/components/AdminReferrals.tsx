"use client";

import { useCallback, useEffect, useState } from "react";

type Row = { uid: string; gamerId: string; referrerUid?: string; referralState?: string; suspended?: boolean; linkedAt?: string; rewardedAt?: string; rewardXp?: number };
type Audit = { id: string; action: string; target: string; reason: string; details: string; createdAt: string };
type Settings = { enabled: boolean; xp: number };
type Report = { settings: Settings; rows: Row[]; identityTotal: number; auditTotal: number; nextPageToken: string; audit: Audit[]; auditNextPageToken: string };
type Action = { action: string; target: string; settings?: Settings };
const date = (value?: string) => value ? new Date(value).toLocaleString() : "—";

async function report(params = new URLSearchParams()) {
  const res = await fetch("/api/admin/referrals?" + params, { cache: "no-store" });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Could not load referrals.");
  return body as Report;
}

export default function AdminReferrals({ refresh }: { refresh: number }) {
  const [data, setData] = useState<Report | null>(null);
  const [settings, setSettings] = useState<Settings>({ enabled: true, xp: 100 });
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [linkedOnly, setLinkedOnly] = useState(true);
  const [action, setAction] = useState<Action | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const load = useCallback(async () => {
    const p = new URLSearchParams();
    if (search) p.set("search", search);
    const result = await report(p);
    return result;
  }, [search]);
  useEffect(() => {
    let active = true;
    void load().then(result => {
      if (active) { setData(result); setSettings(result.settings); setError(""); }
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [load, refresh, revision]);
  async function more(audit: boolean) {
    if (!data) return;
    setBusy(true); setError("");
    try {
      const p = new URLSearchParams();
      if (search) p.set("search", search);
      if (audit) p.set("auditToken", data.auditNextPageToken);
      else p.set("pageToken", data.nextPageToken);
      const next = await report(p);
      setData(old => old && (audit ? { ...old, audit: [...old.audit, ...next.audit], auditNextPageToken: next.auditNextPageToken }
        : { ...old, rows: [...old.rows, ...next.rows], nextPageToken: next.nextPageToken }));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load more."); }
    finally { setBusy(false); }
  }
  async function submit() {
    if (!action || !reason.trim()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const res = await fetch("/api/admin/referrals", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...action, reason: reason.trim() }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Could not save.");
      setAction(null); setReason(""); setNotice("Referral change saved and recorded in the audit log."); setRevision(n => n + 1);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
    finally { setBusy(false); }
  }
  function prepare(next: Action) { setReason(""); setError(""); setNotice(""); setAction(next); }
  const rows = data?.rows.filter(r => !linkedOnly || r.referrerUid) ?? [];
  return <section className="admin-panel grid gap-5">
    <div><p className="admin-eyebrow">Referral management</p><h3 className="text-xl font-black">Referrals</h3></div>
    {error && <p role="alert" className="admin-error">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {!data && <p className="admin-loading" role="status">Loading referral data…</p>}
    {data && <>
      <form className="grid gap-3" onSubmit={e => { e.preventDefault(); prepare({ action: "settings", target: "global", settings }); }}>
        <h4 className="font-black">Program settings</h4>
        <label><input type="checkbox" checked={settings.enabled} onChange={e => setSettings({ ...settings, enabled: e.target.checked })} /> Enable referrals and automatic rewards</label>
        <label className="admin-filter">XP per successful referral
          <input className="admin-input" type="number" min={1} max={10000} required value={settings.xp}
            onChange={e => setSettings({ ...settings, xp: Number(e.target.value) })} /></label>
        <button className="admin-button" disabled={busy}>Review settings change</button>
        <p className="admin-note">Changes apply to future rewards. Pausing holds pending referrals until a qualifying round after resumption.</p>
      </form>
      {action && <form className="grid gap-3 rounded-xl border p-4" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <h4 className="font-black">Confirm {action.action}</h4><p className="admin-note">Target · {action.target}</p>
        {action.action === "approve" && <p className="admin-note">Manual approval awards XP immediately, even without a qualifying round.</p>}
        {action.settings && <p className="admin-note">{action.settings.enabled ? "Enabled" : "Paused"} · {action.settings.xp} XP per referral</p>}
        <label className="admin-filter">Reason for the audit log<input className="admin-input" required maxLength={300} value={reason} onChange={e => setReason(e.target.value)} /></label>
        <div className="flex flex-wrap gap-2"><button className="admin-button" disabled={busy || !reason.trim()}>Confirm change</button>
          <button type="button" className="admin-button" onClick={() => setAction(null)}>Cancel</button></div>
      </form>}
      <div className="grid gap-3"><h4 className="font-black">Players and referral links</h4>
        <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); setSearch(searchInput.trim()); setRevision(n => n + 1); }}>
          <input className="admin-input" placeholder="Gamer ID, player UID or status" aria-label="Search referrals" value={searchInput} maxLength={128} onChange={e => setSearchInput(e.target.value)} />
          <button className="admin-button">Search</button>
        </form>
        <label><input type="checkbox" checked={linkedOnly} onChange={e => setLinkedOnly(e.target.checked)} /> Show linked referrals only</label>
        <div className="admin-table-wrap"><table className="admin-table"><caption className="admin-table-total">{rows.length} loaded matching entries · {data.identityTotal.toLocaleString()} identities total</caption><thead><tr><th>Player / gamer ID</th><th>Inviter UID</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{rows.map(r => <tr key={r.uid}><td><strong>{r.gamerId}</strong><br /><small>{r.uid}</small></td>
            <td>{r.referrerUid || "—"}<br /><small>{date(r.linkedAt)}</small></td><td>{r.referralState || "Unlinked"}{r.suspended ? " · ID suspended" : ""}
              {Boolean(r.rewardXp) && <><br /><small>{r.rewardXp} XP · {date(r.rewardedAt)}</small></>}</td>
            <td><div className="flex flex-wrap gap-1">
              <button className="admin-button" onClick={() => prepare({ action: r.suspended ? "restore" : "suspend", target: r.uid })}>{r.suspended ? "Restore ID" : "Suspend ID"}</button>
              {r.referralState === "pending" && <><button className="admin-button" onClick={() => prepare({ action: "approve", target: r.uid })}>Approve</button>
                <button className="admin-button" onClick={() => prepare({ action: "reject", target: r.uid })}>Reject</button></>}
              {r.referralState === "rewarded" && <button className="admin-button" onClick={() => prepare({ action: "reverse", target: r.uid })}>Reverse reward</button>}
            </div></td></tr>)}</tbody></table></div>
        {!rows.length && <p className="admin-note">No matching links in the loaded pages.</p>}
        {data.nextPageToken && <button className="admin-button" disabled={busy} onClick={() => void more(false)}>Load more players</button>}
        <p className="admin-note">Suspend ID blocks new claims and holds rewards for that inviter. Search an exact gamer ID to find its owner and linked invitees. Search may require loading more pages.</p>
      </div>
      <div className="grid gap-3"><h4 className="font-black">Admin audit log</h4>
        <div className="admin-table-wrap"><table className="admin-table"><caption className="admin-table-total">{data.audit.length} loaded entries · {data.auditTotal.toLocaleString()} audit entries total</caption><thead><tr><th>Date</th><th>Action</th><th>Target</th><th>Reason</th><th>Details</th></tr></thead>
          <tbody>{data.audit.map(a => <tr key={a.id}><td>{date(a.createdAt)}</td><td>{a.action}</td><td>{a.target}</td><td>{a.reason}</td><td>{a.details}</td></tr>)}</tbody></table></div>
        {!data.audit.length && <p className="admin-note">No admin changes recorded yet.</p>}
        {data.auditNextPageToken && <button className="admin-button" disabled={busy} onClick={() => void more(true)}>Load older changes</button>}
      </div>
    </>}
    <button className="admin-button" disabled={busy} onClick={() => setRevision(n => n + 1)}>Refresh referrals</button>
  </section>;
}
