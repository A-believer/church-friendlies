"use client";

import { useEffect, useState } from "react";

type RequestRow = { id: string; uid: string; displayName: string; fromName: string; toName: string; createdAt: string; status: "pending" | "approved" | "rejected" };

export default function AdminDenominationChanges({ refresh }: { refresh: number }) {
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [filter, setFilter] = useState("pending");
  useEffect(() => {
    let active = true;
    fetch("/api/admin/denomination-changes", { cache: "no-store" }).then(async response => {
      const data = await response.json() as { requests?: RequestRow[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not load requests.");
      if (active) { setRequests(data.requests ?? []); setError(""); }
    }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : "Could not load requests."); });
    return () => { active = false; };
  }, [refresh]);
  async function decide(row: RequestRow, decision: "approved" | "rejected") {
    setBusy(row.id); setError("");
    try {
      const response = await fetch("/api/admin/denomination-changes", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: row.id, decision }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not review request.");
      setRequests(rows => rows.map(item => item.id === row.id ? { ...item, status: decision } : item));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not review request."); }
    finally { setBusy(""); }
  }
  const visible = requests.filter(row => filter === "all" || row.status === filter);
  return <section className="admin-panel grid gap-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="admin-eyebrow">Community requests</p><h3 className="text-xl font-black">Denomination changes</h3><p className="admin-note">Review a player’s requested church change. Previous church points stay with that church.</p></div>
      <label className="admin-filter">Show<select className="admin-input" value={filter} onChange={event => setFilter(event.target.value)}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="all">All requests</option></select></label>
    </div>
    {error && <p role="alert" className="admin-error">{error}</p>}
    {!visible.length ? <p className="admin-note">No {filter === "all" ? "denomination change" : filter} requests.</p> : <div className="denomination-request-list">{visible.map(row => <article className="denomination-request" key={row.id}>
      <div><strong>{row.displayName}</strong><p>{row.fromName} <span aria-hidden>→</span> {row.toName}</p><small>{new Date(row.createdAt).toLocaleString()} · {row.uid}</small></div>
      <div className="flex flex-wrap items-center gap-2"><span className={`denomination-request-status ${row.status}`}>{row.status}</span>
        {row.status === "pending" && <><button className="admin-primary" disabled={Boolean(busy)} onClick={() => void decide(row, "approved")}>{busy === row.id ? "Saving…" : "Approve"}</button><button className="admin-button" disabled={Boolean(busy)} onClick={() => void decide(row, "rejected")}>Reject</button></>}
      </div>
    </article>)}</div>}
  </section>;
}
