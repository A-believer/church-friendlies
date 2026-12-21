"use client";
import { useRef, type ReactNode } from "react";

export default function InfoButton({ title, children }: { title: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className="info-button" aria-label={"About " + title} onClick={() => dialog.current?.showModal()}>i</button>
    <dialog ref={dialog} className="account-dialog">
      <div className="grid gap-4"><h2 className="text-xl font-black">{title}</h2>
        <div>{children}</div><button className="invite-action" onClick={() => dialog.current?.close()}>Got it</button></div>
    </dialog>
  </>;
}
