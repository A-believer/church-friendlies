"use client";
import { useEffect, useState } from "react";

type Report = {
  players: number; xp: number; referrals: number; hardUnlocked: number; expertUnlocked: number;
  bands: { from: number; to: number; players: number }[];
  recent: { id: string; referrer: string; referred: string; xp: number; createdAt: string }[];
};
export default function AdminProgression({ refresh }: { refresh: number }) {
  const [data, setData] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    fetch("/api/admin/progression", { cache: "no-store" }).then(async res => {
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Could not load progression.");
      return body as Report;
    }).then(report => { if (active) { setData(report); setError(""); } })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "Could not load progression."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh, retry]);
  const stats = [
    ["Tracked players", data?.players], ["Lifetime XP", data?.xp], ["Successful referrals", data?.referrals],
    ["Hard unlocked", data?.hardUnlocked], ["Expert unlocked", data?.expertUnlocked],
  ] as const;
  return <section className="admin-panel grid gap-4">
    <div><p className="admin-eyebrow">Player progression</p><h3 className="text-xl font-black">XP & referrals</h3></div>
    {loading && <p className="admin-loading" role="status">Loading progression…</p>}
    {error && <div role="alert" className="admin-error"><p>{error}</p>
      <button className="admin-button" onClick={() => { setLoading(true); setRetry(n => n + 1); }}>Retry</button></div>}
    {data && <>
      <div className="admin-stats audience-stats">{stats.map(([label, value]) =>
        <div className="admin-stat" key={label}><p>{label}</p><strong>{value?.toLocaleString() ?? "—"}</strong></div>)}</div>
      <div className="grid gap-3"><h4 className="font-black">Level distribution</h4>
        {data.bands.map(b => <div key={b.from} className="progress-band">
          <span>Level {b.from === b.to ? b.from : b.from + "–" + b.to}</span>
          <div className="progress-band-track"><div style={{ width: (data.players ? b.players / data.players * 100 : 0) + "%" }} /></div>
          <strong>{b.players.toLocaleString()}</strong>
        </div>)}
      </div>
      <div className="grid gap-3"><h4 className="font-black">Recent successful referrals</h4>
        <p className="admin-note">Recent rewards. Manage reward amounts and corrections in Referral controls.</p>
        <div className="admin-table-wrap"><table className="admin-table">
          <caption className="admin-table-total">{data.recent.length} recent referral rewards shown · latest 10 records checked</caption>
          <thead><tr><th>Date</th><th>Inviter ID</th><th>New player ID</th><th>XP</th></tr></thead>
          <tbody>{data.recent.map(r => <tr key={r.id}><td>{r.createdAt ? new Date(r.createdAt).toLocaleString() : "—"}</td>
            <td title={r.referrer}>{r.referrer.slice(0, 8)}…</td><td title={r.referred}>{r.referred.slice(0, 8)}…</td><td>+{r.xp}</td></tr>)}</tbody>
        </table></div>
        {!data.recent.length && <p className="admin-note">No successful referrals yet.</p>}
      </div>
      <p className="admin-note">Counts include accounts with an XP record. Level unlocks use lifetime XP. Data may be cached for up to 30 seconds.</p>
    </>}
  </section>;
}
