"use client";
import { useEffect, useRef, type ReactNode } from "react";
export default function StoryDialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);
  return <dialog ref={ref} className="trail-dialog" onCancel={close} onClick={e => { if (e.target === e.currentTarget) close(); }} aria-label={title}>
    <div className="trail-dialog-inner"><div className="trail-dialog-heading"><h2>{title}</h2>
      <button className="story-quiet" onClick={close} aria-label="Close dialog">✕</button></div>{children}</div>
  </dialog>;
}

