"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { createChallenge } from "@/lib/challenges";
import { firebaseConfigured } from "@/lib/firebase";
import { LEVEL_INFO, LEVELS, type Difficulty } from "@/lib/questions";
import type { Profile } from "@/lib/profile";
import ControlIcon from "./ControlIcon";
import { DIFFICULTY_UNLOCK } from "@/lib/game-unlocks";
import { usePlayerLevel } from "@/lib/use-player-level";
import DuelCard from "./DuelCard";

export default function ShareInvite({ profile, onProfileChange }: {
  profile: Profile; onProfileChange: (profile: Profile) => void;
}) {
  const player = usePlayerLevel();
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [friendName, setFriendName] = useState("");
  const [friendChurch, setFriendChurch] = useState("");
  const [level, setLevel] = useState<Difficulty>("easy");
  const [id, setId] = useState("");
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const greeting = friendName.trim() ? `Hi ${friendName.trim()}${friendChurch.trim() ? ` from ${friendChurch.trim()}` : ""}! ` : "";
  const message = `${greeting}${name.trim()} from ${profile.denomName} challenges you to a Bible quiz on Church Friendlies! ${url}`;

  function open() {
    setName(profile.displayName ?? "");
    setStatus("");
    dialog.current?.showModal();
  }
  async function create() {
    if (!name.trim()) return;
    setBusy(true); setStatus("");
    try {
      const player = { ...profile, displayName: name.trim() };
      const challengeId = await createChallenge(player, level);
      onProfileChange(player);
      setId(challengeId);
      setUrl(new URL(`/challenge/${challengeId}`, window.location.origin).toString());
    } catch { setStatus("Could not create the challenge. Check your connection and try again."); }
    finally { setBusy(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(message); setStatus("Invite message copied."); }
    catch { setStatus("Select and copy the link below."); }
  }
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: "Church Friendlies challenge", text: message });
      else await copy();
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) setStatus("Sharing is unavailable. Copy the link instead.");
    }
  }
  return <>
    <button type="button" onClick={open} className="compact-button"><ControlIcon name="invite" size={18} /> Invite a friend</button>
    <dialog ref={dialog} className="share-dialog">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-xl font-black">Challenge a friend</h2>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Close invite" className="close-invite">×</button>
      </div>
      {!id ? <form className="mt-4 grid gap-3" onSubmit={e => { e.preventDefault(); void create(); }}>
        <p className="text-sm">Invite a friend to the same five questions. Friends from any church can join. The first three friendly duels each day can earn XP. Church rankings stay unchanged.</p>
        <label className="admin-filter">Your player name
          <input className="admin-input" value={name} maxLength={40} required placeholder="Name your friend will see" onChange={e => setName(e.target.value)} />
        </label>
        <p className="text-sm">Your church · <strong>{profile.denomName}</strong></p>
        <label className="admin-filter">Friend’s name · optional
          <input className="admin-input" value={friendName} maxLength={40} onChange={e => setFriendName(e.target.value)} placeholder="Personalize the message" />
        </label>
        <label className="admin-filter">Friend’s church · optional
          <input className="admin-input" value={friendChurch} maxLength={60} onChange={e => setFriendChurch(e.target.value)} placeholder="Include their church in the greeting" />
        </label>
        <label className="admin-filter">Difficulty
          <select className="admin-input" value={level} onChange={e => setLevel(e.target.value as Difficulty)}>
            {LEVELS.map(l => <option key={l} value={l} disabled={player.level < DIFFICULTY_UNLOCK[l]}>
              {LEVEL_INFO[l].name}{player.level < DIFFICULTY_UNLOCK[l] ? " · Level " + DIFFICULTY_UNLOCK[l] : ""}
            </option>)}
          </select>
        </label>
        <p className="text-xs text-slate-500">Your name and church appear on the challenge link. The first friend to accept joins. Links expire after 24 hours.</p>
        {!firebaseConfigured && <p role="alert">Online challenges require Firebase.</p>}
        <button className="invite-action" disabled={busy || !firebaseConfigured || !name.trim()}>{busy ? "Creating…" : "Create challenge link"}</button>
      </form> : <div className="mt-4 grid gap-3">
        <p>Share this link with your friend, then open the waiting room.</p>
        <input className="invite-link" aria-label="Challenge link" readOnly value={url} onFocus={e => e.target.select()} />
        <div className="flex flex-wrap gap-2">
          <button className="invite-action" onClick={() => void share()}>Share</button>
          <a className="invite-trigger" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">WhatsApp</a>
          <button className="invite-trigger" onClick={() => void copy()}>Copy message</button>
        </div>
        <Link className="invite-action" href={`/challenge/${id}`}>Open waiting room</Link>
        <DuelCard kind="invite" title={`${name.trim()}’s Bible challenge`} detail={`${LEVEL_INFO[level].name} · 5 questions`} link={url} />
        <button className="text-sm underline" onClick={() => { setId(""); setUrl(""); setStatus(""); }}>Create another challenge</button>
      </div>}
      <p role="status" className="mt-3 text-sm">{status}</p>
    </dialog>
  </>;
}
