"use client";

import { useRef, useState } from "react";
import type { Profile } from "@/lib/profile";

export default function ShareInvite({ profile }: { profile: Profile }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("");
  const church = profile.denomKey === "unaffiliated" ? "" : profile.denomName;
  const message = church
    ? `Join me on Church Friendlies! Play Bible quizzes for ${church} and help our church climb the leaderboard.`
    : "Join me on Church Friendlies for a friendly Bible quiz!";

  function openInvite() {
    const link = new URL("/", window.location.origin);
    if (church) link.searchParams.set("church", church);
    setUrl(link.toString());
    setStatus("");
    dialog.current?.showModal();
  }

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: "Church Friendlies", text: message, url });
        setStatus("Invite shared.");
        return;
      }
      await copy();
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        setStatus("Sharing is unavailable. Copy the link below.");
      }
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Invite link copied.");
    } catch {
      setStatus("Select the link and copy it to share.");
    }
  }

  return <>
    <button type="button" onClick={openInvite} className="invite-trigger">
      <svg aria-hidden width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 16V3m-5 5 5-5 5 5M5 14v6h14v-6" />
      </svg>
      Share with friends
    </button>
    <dialog ref={dialog} className="share-dialog">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-xl font-black">Invite a friend</h2>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Close invite" className="close-invite">×</button>
      </div>
      <p className="mt-2 text-sm opacity-80">{message}</p>
      <label htmlFor="invite-link" className="mt-5 block text-sm font-bold">Invite link</label>
      <input id="invite-link" readOnly value={url} onFocus={(e) => e.target.select()} className="invite-link" />
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={() => void share()} className="invite-action">Share invite</button>
        <button type="button" onClick={() => void copy()} className="invite-trigger">Copy link</button>
      </div>
      <p role="status" className="mt-2 text-sm">{status}</p>
    </dialog>
  </>;
}
