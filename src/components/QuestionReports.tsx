"use client";

import { useEffect, useState } from "react";
import type { QuestionReport } from "@/lib/question-reports";

type Page = { reports: QuestionReport[]; nextPageToken: string };
const reasonLabel: Record<QuestionReport["reason"], string> = {
  "wrong-answer": "Answer may be wrong", unclear: "Wording is unclear",
  "bad-reference": "Reference seems wrong", other: "Something else",
};

export default function QuestionReports() {
  const [page, setPage] = useState<Page | null>(null);
  const [tokens, setTokens] = useState<string[]>([""]);
  const [index, setIndex] = useState(0);
  const [showResolved, setShowResolved] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/admin/question-reports?${new URLSearchParams({ pageToken: tokens[index] })}`, {
      cache: "no-store", signal: controller.signal,
    }).then(async response => {
      const data = await response.json() as Page & { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not load reports.");
      setPage(data); setError("");
    }).catch(cause => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load reports.");
    });
    return () => controller.abort();
  }, [index, reload, tokens]);

  async function update(report: QuestionReport) {
    const status = report.status === "open" ? "resolved" : "open";
    setBusy(report.id); setError("");
    try {
      const response = await fetch("/api/admin/question-reports", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: report.id, revision: report.revision, status }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not update report.");
      setReload(value => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update report.");
    } finally { setBusy(""); }
  }

  const visible = (page?.reports ?? []).filter(report => showResolved || report.status === "open");
  return <section className="admin-panel grid gap-4" aria-labelledby="question-reports-heading">
    <div className="admin-heading">
      <div><p className="admin-eyebrow">Player feedback</p><h3 id="question-reports-heading" className="text-xl font-black">Question reports</h3>
        <p className="admin-note">Reports keep a snapshot of the question as it appeared when the player flagged it.</p></div>
      <label className="admin-filter">Show
        <select className="admin-input" value={showResolved ? "all" : "open"} onChange={e => setShowResolved(e.target.value === "all")}>
          <option value="open">Open reports</option><option value="all">All reports</option>
        </select>
      </label>
    </div>
    {error && <p role="alert" className="admin-error">{error} <button className="table-link" onClick={() => setReload(value => value + 1)}>Retry</button></p>}
    {!page && !error && <p role="status" className="admin-loading">Loading reports…</p>}
    {page && <>
      <p className="admin-note">{visible.length} {showResolved ? "reports on this page" : "open reports on this page"}</p>
      <div className="question-list">
        {visible.map(report => <article key={report.id} className="question-list-item">
          <div className="min-w-0 flex-1">
            <p className="admin-eyebrow">{report.status === "open" ? "Open" : "Resolved"} · {reasonLabel[report.reason] ?? "Something else"} · {report.questionId}</p>
            <h4 className="font-bold">{report.question}</h4>
            <p className="admin-note">Answer: {report.answer} · {report.reference}</p>
            {report.note && <p className="mt-2 text-sm">Player note: {report.note}</p>}
            <p className="mt-1 text-xs text-slate-500">{report.createdAt ? new Date(report.createdAt).toLocaleString() : "Date unavailable"}</p>
          </div>
          <button className="admin-button" disabled={busy === report.id} onClick={() => void update(report)}>
            {busy === report.id ? "Saving…" : report.status === "open" ? "Mark reviewed" : "Reopen"}
          </button>
        </article>)}
        {visible.length === 0 && <p className="admin-note">No {showResolved ? "reports" : "open reports"} on this page.</p>}
      </div>
      <div className="admin-pager">
        <button className="admin-button" disabled={index === 0} onClick={() => setIndex(value => Math.max(0, value - 1))}>Previous</button>
        <span>Page {index + 1}</span>
        <button className="admin-button" disabled={!page.nextPageToken} onClick={() => {
          if (!page.nextPageToken) return;
          setTokens(old => old[index + 1] ? old : [...old, page.nextPageToken]);
          setIndex(value => value + 1);
        }}>Next</button>
      </div>
    </>}
  </section>;
}
