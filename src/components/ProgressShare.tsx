"use client";

import { useEffect, useRef, useState } from "react";
import { localShareProgress, progressImage, shareCaption, type ShareStats } from "@/lib/progress-sharing";
import { ensureSignedIn } from "@/lib/firebase";

export function ShareMyProgress() {
  const [status, setStatus] = useState("");
  async function open() {
    try {
      const user = await ensureSignedIn();
      const stats = localShareProgress(user.uid);
      if (!stats) { setStatus("Complete a round on this device to share progress."); return; }
      setStatus("");
      window.dispatchEvent(new CustomEvent<ShareStats>("share-progress-milestone", { detail: stats }));
    } catch { setStatus("Progress is temporarily unavailable."); }
  }
  return <div className="progress-share-actions">
    <button className="compact-button" onClick={() => void open()}>Share my progress</button>
    {status && <p role="status">{status}</p>}
  </div>;
}

export function ShareProgressButton({ stats }: { stats: ShareStats }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function share() {
    setBusy(true); setStatus("");
    try {
      const blob = await progressImage(stats);
      const file = new File([blob], "church-friendlies-progress.png", { type: "image/png" });
      const caption = shareCaption(stats);
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Church Friendlies", text: caption });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = file.name; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setStatus("Card downloaded. Upload it to your favorite social app.");
      }
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) setStatus("Couldn’t share the card. Please try again.");
    } finally { setBusy(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(shareCaption(stats)); setStatus("Caption copied."); }
    catch { setStatus("Couldn’t copy the caption."); }
  }
  return <div className="progress-share-actions">
    <button type="button" className="compact-button compact-primary" disabled={busy} onClick={() => void share()}>Share card</button>
    <button type="button" className="compact-button" onClick={() => void copy()}>Copy caption</button>
    {status && <p className="learning-description" role="status">{status}</p>}
  </div>;
}

export default function ProgressSharePrompt() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [stats, setStats] = useState<ShareStats | null>(null);
  useEffect(() => {
    const show = (event: Event) => setStats((event as CustomEvent<ShareStats>).detail);
    window.addEventListener("share-progress-milestone", show);
    return () => window.removeEventListener("share-progress-milestone", show);
  }, []);
  useEffect(() => { if (stats && !dialog.current?.open) dialog.current?.showModal(); }, [stats]);
  return <dialog ref={dialog} className="share-dialog progress-dialog" onClose={() => setStats(null)}>
    {stats && <div className="grid gap-4">
      <p className="feature-eyebrow">Progress milestone</p>
      <h2 className="text-2xl font-black">Share your progress?</h2>
      <p>You’ve completed {stats.rounds} rounds and earned {stats.xp} XP on this device.</p>
      <ShareProgressButton stats={stats} />
      <button className="compact-button" onClick={() => dialog.current?.close()}>Maybe later</button>
    </div>}
  </dialog>;
}
