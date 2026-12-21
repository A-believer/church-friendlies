"use client";
import { useEffect, useState } from "react";
import { initializeProgress } from "@/lib/level-progress";

export default function ProgressSync() {
  const [error, setError] = useState(false);
  useEffect(() => {
    const fail = () => setError(true);
    const saved = () => setError(false);
    initializeProgress().catch(fail);
    window.addEventListener("progress-save-error", fail);
    window.addEventListener("progress-saved", saved);
    return () => {
      window.removeEventListener("progress-save-error", fail);
      window.removeEventListener("progress-saved", saved);
    };
  }, []);
  return error ? <p role="status" className="rounded-xl bg-amber-100 p-2 text-sm text-amber-900">Cloud progress could not sync. Check your connection and reload before playing more.</p> : null;
}
