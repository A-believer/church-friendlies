"use client";

import { useEffect, useMemo, useState } from "react";
import { LEVELS, LEVEL_INFO, type Difficulty, type Question } from "@/lib/questions";
import { validQuestion, type ManagedQuestion } from "@/lib/question-bank";
import { ADMIN_PAGE_SIZE } from "@/lib/admin-pagination";

const empty = (): Question => ({ id: "", difficulty: "easy", question: "", options: ["", "", "", ""], reference: "", explanation: "" });
const pageSize = ADMIN_PAGE_SIZE;

export default function QuestionManager({ refresh }: { refresh: number }) {
  const [rows, setRows] = useState<ManagedQuestion[]>([]);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<Difficulty | "all">("all");
  const [showDeleted, setShowDeleted] = useState(false);
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<ManagedQuestion | "new" | null>(null);
  const [draft, setDraft] = useState<Question>(empty);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState<ManagedQuestion | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const res = await fetch("/api/admin/questions", { cache: "no-store", signal: controller.signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load questions.");
        if (!controller.signal.aborted) { setRows(data.questions); setError(""); }
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Could not load questions.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }
    void load();
    return () => controller.abort();
  }, [refresh, reload]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return rows.filter(q => q.deleted === showDeleted && (level === "all" || q.difficulty === level)
      && (!term || [q.question, q.reference, ...q.options, q.id].some(s => s.toLocaleLowerCase().includes(term))));
  }, [rows, search, level, showDeleted]);
  const lastPage = Math.max(0, Math.ceil(filtered.length / pageSize) - 1);
  const currentPage = Math.min(page, lastPage);

  function open(q: ManagedQuestion | "new") {
    setEditing(q); setConfirm(null); setError(""); setNotice("");
    setDraft(q === "new" ? { ...empty(), difficulty: level === "all" ? "easy" : level }
      : { id: q.id, difficulty: q.difficulty, question: q.question, reference: q.reference, options: [...q.options], explanation: q.explanation ?? "" });
  }
  async function mutate(action: "create" | "edit" | "delete" | "restore", item?: ManagedQuestion) {
    setBusy(true); setError(""); setNotice("");
    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...(item ? { id: item.id, revision: item.revision } : {}),
          ...(action === "create" || action === "edit" ? { question: draft } : {}) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save the question.");
      setEditing(null); setConfirm(null); setNotice(action === "delete" ? "Question deleted." : action === "restore" ? "Question restored." : "Question saved.");
      setReload(n => n + 1);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save the question."); }
    finally { setBusy(false); }
  }
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!validQuestion({ ...draft, id: draft.id || "new" })) {
      setError("Enter a question, reference and four distinct answers."); return;
    }
    void mutate(editing === "new" ? "create" : "edit", editing && editing !== "new" ? editing : undefined);
  }
  return <section className="admin-panel grid gap-4">
    <div className="admin-heading">
      <div><p className="admin-eyebrow">Content</p><h3 className="text-xl font-black">Question bank</h3>
        <p className="admin-note">Manage the questions used in new games.</p></div>
      <button className="admin-primary" onClick={() => open("new")}>+ New question</button>
    </div>
    <div className="admin-stats audience-stats">
      <div className="admin-stat"><p>Active questions</p><strong>{rows.filter(q => !q.deleted).length.toLocaleString()}</strong></div>
      <div className="admin-stat"><p>Deleted questions</p><strong>{rows.filter(q => q.deleted).length.toLocaleString()}</strong></div>
    </div>
    {error && <p role="alert" className="admin-error">{error} <button className="table-link" onClick={() => setReload(n => n + 1)}>Refresh bank</button></p>}
    {notice && <p role="status" className="admin-note">{notice}</p>}
    {editing ? <form className="question-editor grid gap-4" onSubmit={save}>
      <div className="admin-heading"><h4 className="text-lg font-black">{editing === "new" ? "Create question" : "Edit question"}</h4>
        <button type="button" className="admin-button" onClick={() => { setEditing(null); setError(""); }}>Cancel</button></div>
      <label className="admin-filter">Difficulty
        <select className="admin-input" value={draft.difficulty} onChange={e => setDraft({ ...draft, difficulty: e.target.value as Difficulty })}>
          {LEVELS.map(l => <option key={l} value={l}>{LEVEL_INFO[l].name}</option>)}
        </select>
      </label>
      <label className="admin-filter">Question
        <textarea className="admin-input" rows={3} maxLength={500} required value={draft.question}
          onChange={e => setDraft({ ...draft, question: e.target.value })} />
      </label>
      <fieldset className="grid gap-3">
        <legend className="admin-note mb-2 font-bold">Answers · the correct answer is shuffled during play</legend>
        {draft.options.map((opt, i) => <label key={i} className="admin-filter">{i === 0 ? "Correct answer" : `Incorrect answer ${i}`}
          <input className="admin-input" required maxLength={200} value={opt}
            onChange={e => { const options = [...draft.options] as Question["options"]; options[i] = e.target.value; setDraft({ ...draft, options }); }} />
        </label>)}
      </fieldset>
      <label className="admin-filter">Bible reference
        <input className="admin-input" required maxLength={160} placeholder="e.g. John 3:16" value={draft.reference}
          onChange={e => setDraft({ ...draft, reference: e.target.value })} />
      </label>
      <label className="admin-filter">Why this answer is correct
        <textarea className="admin-input" rows={3} maxLength={800} value={draft.explanation ?? ""}
          onChange={e => setDraft({ ...draft, explanation: e.target.value })}
          placeholder="Explain how the cited passage supports the correct answer." />
      </label>
      <button className="admin-primary" disabled={busy}>{busy ? "Saving…" : "Save question"}</button>
    </form> : <>
      <div className="question-filters">
        <label className="admin-filter">Search
          <input className="admin-input" type="search" placeholder="Question, answer or reference" value={search}
            onChange={e => { setSearch(e.target.value); setPage(0); }} />
        </label>
        <label className="admin-filter">Difficulty
          <select className="admin-input" value={level} onChange={e => { setLevel(e.target.value as typeof level); setPage(0); }}>
            <option value="all">All levels</option>{LEVELS.filter(l => rows.some(q => q.difficulty === l && q.deleted === showDeleted)).map(l => <option key={l} value={l}>{LEVEL_INFO[l].name}</option>)}
          </select>
        </label>
        <label className="admin-filter">Status
          <select className="admin-input" value={showDeleted ? "deleted" : "active"}
            onChange={e => { setShowDeleted(e.target.value === "deleted"); setLevel("all"); setPage(0); }}>
            <option value="active">Active</option><option value="deleted">Deleted</option>
          </select>
        </label>
      </div>
      {loading && <p className="admin-loading" role="status">Loading questions…</p>}
      {!loading && <p className="admin-note">{filtered.length.toLocaleString()} questions</p>}
      <div className="question-list">
        {filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map(q => <article key={q.id} className="question-list-item">
          <div className="min-w-0">
            <p className="admin-eyebrow">{LEVEL_INFO[q.difficulty].name} · {q.reference}</p>
            <h4 className="font-bold">{q.question}</h4>
            <p className="admin-note">Answer · {q.options[0]}</p>
            {q.explanation && <p className="mt-1 text-sm text-slate-600">Why · {q.explanation}</p>}
          </div>
          {confirm?.id === q.id ? <div className="grid gap-2" role="group" aria-label="Confirm question deletion">
            <p className="font-bold">Delete this question?</p>
            <p className="admin-note">Removed from new games. Restore it from Deleted.</p>
            <div className="flex flex-wrap gap-2">
              <button className="admin-button" onClick={() => setConfirm(null)}>Cancel</button>
              <button className="admin-primary" disabled={busy} onClick={() => void mutate("delete", confirm)}>Confirm delete</button>
            </div>
          </div> : <div className="flex flex-wrap gap-2">
            {q.deleted ? <button className="admin-button" disabled={busy} onClick={() => void mutate("restore", q)}>Restore</button> : <>
              <button className="admin-button" onClick={() => open(q)}>Edit</button>
              <button className="admin-button question-delete" onClick={() => { setConfirm(q); setError(""); }}>Delete</button>
            </>}
          </div>}
        </article>)}
      </div>
      {!loading && filtered.length === 0 && <p className="admin-note">No questions match these filters.</p>}
      {filtered.length > pageSize && <div className="admin-pager">
        <button className="admin-button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</button>
        <span>Page {currentPage + 1} of {lastPage + 1} · {pageSize} per page</span>
        <button className="admin-button" disabled={currentPage === lastPage} onClick={() => setPage(currentPage + 1)}>Next</button>
      </div>}
    </>}
  </section>;
}
