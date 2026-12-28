"use client";
import { useEffect, useRef, useState } from "react";
import { firebaseConfigured } from "@/lib/firebase";
import { referralRequest } from "@/lib/referrals";
import { normalizeGamerId, validGamerId } from "@/lib/gamer-id";
import { useProfile } from "@/lib/profile";
import { savePlayerProfile } from "@/lib/player-profile";

export function openReferrals() { window.dispatchEvent(new Event("open-referrals")); }
export function ReferralButton() {
  return <button type="button" className="account-button" onClick={openReferrals}>Invite & earn</button>;
}

export default function ReferralCenter() {
  const { profile } = useProfile();
  const currentProfile = useRef(profile);
  useEffect(() => { currentProfile.current = profile; }, [profile]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [id, setId] = useState("");
  const [code, setCode] = useState("");
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState("");
  const [banner, setBanner] = useState("");
  const [busy, setBusy] = useState(false);
  const [reward, setReward] = useState(100);
  const [enabled, setEnabled] = useState(true);
  const [suspended, setSuspended] = useState(false);
  const [referralState, setReferralState] = useState("");
  useEffect(() => {
    if (!firebaseConfigured) return;
    let active = true;
    async function open() {
      setStatus(""); if (!dialog.current?.open) dialog.current?.showModal();
      try {
        if (currentProfile.current?.displayName) await savePlayerProfile(currentProfile.current);
        const data = await referralRequest("get");
        if (active) { setId(data.gamerId ?? ""); setCount(data.referrals ?? 0); setReward(data.referralXp ?? 100);
          setEnabled(data.referralEnabled ?? true); setSuspended(data.suspended ?? false); setReferralState(data.referralState ?? ""); }
      } catch { if (active) setStatus("Could not load your gamer ID. Please reopen to retry."); }
    }
    window.addEventListener("open-referrals", open);
    const url = new URL(window.location.href);
    if (url.searchParams.get("openReferrals") === "1") {
      url.searchParams.delete("openReferrals"); window.history.replaceState(null, "", url);
      void open();
    }
    const ref = url.searchParams.get("ref")?.toUpperCase();
    if (ref && validGamerId(ref)) {
      void referralRequest("claim", ref).then(() => {
        if (!active) return;
        setBanner("Referral linked. Finish a scored round to complete the invitation.");
        url.searchParams.delete("ref"); window.history.replaceState(null, "", url);
      }).catch(e => { if (active) { setCode(ref); setBanner(e instanceof Error ? e.message : "Could not link referral."); } });
    }
    return () => { active = false; window.removeEventListener("open-referrals", open); };
  }, []);
  async function claim() {
    setBusy(true); setStatus("");
    try {
      const result = await referralRequest("claim", code.trim().toUpperCase());
      setReferralState(result.referralState ?? "pending");
      setStatus("Referral linked. Finish a scored round to complete it.");
      setBanner("");
    } catch (e) { setStatus(e instanceof Error ? e.message : "Could not link referral."); }
    finally { setBusy(false); }
  }
  async function share() {
    const url = new URL("/", window.location.origin); url.searchParams.set("ref", id);
    const text = "Join Church Friendlies for Bible quizzes. My gamer ID is " + id + ". " + url;
    try {
      if (navigator.share) await navigator.share({ title: "Church Friendlies", text });
      else { await navigator.clipboard.writeText(text); setStatus("Invite link copied."); }
    } catch (e) { if (!(e instanceof Error && e.name === "AbortError")) setStatus("Could not share. Copy the link below."); }
  }
  async function copy() {
    const url = new URL("/", window.location.origin); url.searchParams.set("ref", id);
    try { await navigator.clipboard.writeText(url.toString()); setStatus("Invite link copied."); }
    catch { setStatus("Clipboard unavailable. Select the link to copy it."); }
  }
  if (!firebaseConfigured) return null;
  return <>
    {banner && <div className="referral-banner" role="status">{banner}
      <button className="account-button" onClick={() => setBanner("")} aria-label="Dismiss referral message">×</button></div>}
    <dialog ref={dialog} className="account-dialog">
      <div className="grid gap-4">
        <div className="flex items-center justify-between"><h2 className="text-xl font-black">Invite & earn</h2>
          <button className="account-button" onClick={() => dialog.current?.close()} aria-label="Close referrals">×</button></div>
      <p>{enabled ? `Earn ${reward.toLocaleString()} XP when a new friend joins with your gamer ID and completes a scored round with a correct answer.` : "Referrals are currently paused."}</p>
        <div className="referral-id"><small>Your referral ID · also your profile ID</small><strong>{id || "Loading…"}</strong>
          <small>{count} successful referrals</small></div>
        {suspended && <p role="status">Sharing is paused for this gamer ID.</p>}
        {referralState && <p role="status">Your referral · {referralState}</p>}
        {id && enabled && !suspended && <><button className="invite-action" onClick={() => void share()}>Share invite</button>
          <label className="grid gap-1 text-sm">Invite link
            <input className="admin-input" readOnly value={typeof window !== "undefined" ? window.location.origin + "/?ref=" + id : ""} onFocus={e => e.target.select()} /></label>
          <button className="account-button" onClick={() => void copy()}>Copy link</button></>}
        {!referralState && <form className="grid gap-2" onSubmit={e => { e.preventDefault(); void claim(); }}>
          <label htmlFor="referral-code" className="font-bold">Have a friend’s gamer ID?</label>
          <input id="referral-code" className="admin-input" value={code} maxLength={15}
            onChange={e => setCode(normalizeGamerId(e.target.value))} placeholder="e.g. MINT-DOVE-482" />
          <button className="account-button" disabled={busy || !enabled || !validGamerId(code)}>Apply referral</button>
        </form>}
        {status && <p role="status">{status}</p>}
      </div>
    </dialog>
  </>;
}
