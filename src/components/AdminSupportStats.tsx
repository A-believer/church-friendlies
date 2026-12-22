"use client";

import { useEffect, useState } from "react";

export default function AdminSupportStats({ refresh }: { refresh: number }) {
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/support", { cache: "no-store", signal: controller.signal })
      .then(async res => {
        if (!res.ok) throw new Error();
        return await res.json() as { uniqueClickers: number };
      })
      .then(data => { setCount(data.uniqueClickers); setError(""); })
      .catch(() => { if (!controller.signal.aborted) setError("Support statistics are temporarily unavailable."); });
    return () => controller.abort();
  }, [refresh]);
  return <section className="admin-panel grid gap-3" aria-label="Support link statistics">
    <h3 className="text-xl font-black">App support</h3>
    {error ? <p role="alert" className="admin-error">{error}</p> : <div className="admin-stats">
      <div className="admin-stat"><p>Unique support link clickers · browsers</p>
        <strong>{count === null ? "—" : count.toLocaleString()}</strong></div>
    </div>}
    <p className="admin-note">All-time tracked browsers that opened the support link. Repeat clicks from the same browser count once. This does not measure contributions.</p>
  </section>;
}
