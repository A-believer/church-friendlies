"use client";

import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, type OAuthCredential } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { ensureSignedIn, firebaseConfigured, getFirebase } from "@/lib/firebase";
import { googleAccount, googleConflict, restoreAccount, switchGoogle } from "@/lib/account";
import { useProfile } from "@/lib/profile";
import { savePlayerProfile } from "@/lib/player-profile";
import { xpProgress } from "@/lib/player-xp";
import { trackEvent } from "@/lib/analytics";
import { motion, useReducedMotion } from "framer-motion";

export function openAccount() { window.dispatchEvent(new Event("open-player-account")); }

export function PlayerCard({ name }: { name?: string }) {
  const reduced = useReducedMotion();
  const [xp, setXp] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!firebaseConfigured) return;
    let stop: (() => void) | undefined;
    let active = true;
    const unsubscribe = onAuthStateChanged(getFirebase().auth, user => {
      stop?.();
      if (!user) return;
      stop = onSnapshot(doc(getFirebase().db, "playerXp", user.uid), snap => {
        if (active) { setXp(Number(snap.data()?.xp ?? 0)); setReady(true); }
      }, () => { if (active) setReady(false); });
    });
    void ensureSignedIn().catch(() => {});
    return () => { active = false; stop?.(); unsubscribe(); };
  }, []);
  const p = xpProgress(xp);
  return <section className="player-card">
    <div className="player-badge" aria-hidden>✦</div>
    <div className="player-details">
      <div className="player-heading"><strong>{name || "Player"}</strong><span>Level {p.level}</span></div>
      <div className="xp-track" role="progressbar" aria-label="Level progress" aria-valuemin={0}
        aria-valuemax={100} aria-valuenow={Math.round(p.fraction * 100)}>
        <motion.span key={p.level} initial={reduced ? false : { width: "0%" }}
          animate={{ width: (p.fraction * 100) + "%" }} transition={{ duration: reduced ? 0 : .9, ease: "easeOut" }} />
      </div>
      <small>{ready ? p.xp.toLocaleString() + (p.maxed ? " XP · Maximum level" : " XP · " + p.next.toLocaleString() + " XP for next level") : "XP syncing"}</small>
    </div>
    <button className="account-button" onClick={openAccount} aria-label="Open player account">Profile</button>
  </section>;
}

export default function AccountCenter() {
  const { profile, loaded, setProfile } = useProfile();
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [google, setGoogle] = useState(false);
  const [conflict, setConflict] = useState<OAuthCredential | null>(null);
  useEffect(() => {
    const open = () => { setName(profile?.displayName ?? ""); setError(""); setConflict(null); dialog.current?.showModal(); };
    window.addEventListener("open-player-account", open);
    if (loaded && profile && !profile.displayName) open();
    return () => window.removeEventListener("open-player-account", open);
  }, [loaded, profile]);
  useEffect(() => {
    if (!firebaseConfigured) return;
    let stop: (() => void) | undefined;
    let previous: number | undefined;
    let previousReferrals: number | undefined;
    const unsubscribe = onAuthStateChanged(getFirebase().auth, u => {
      setGoogle(Boolean(u && !u.isAnonymous));
      stop?.(); previous = undefined; previousReferrals = undefined;
      if (u) stop = onSnapshot(doc(getFirebase().db, "playerXp", u.uid), snap => {
        const level = xpProgress(Number(snap.data()?.xp ?? 0)).level;
        const referrals = Number(snap.data()?.referrals ?? 0);
        if (previousReferrals !== undefined && referrals > previousReferrals) {
          window.dispatchEvent(new CustomEvent("player-xp-earned", { detail: (referrals - previousReferrals) * 100 }));
          void trackEvent("referral_completed", { count: referrals - previousReferrals });
        }
        previousReferrals = referrals;
        if (previous !== undefined && level > previous) {
          void trackEvent("player_level_up", { level });
        }
        previous = level;
      }, () => {});
    });
    return () => { stop?.(); unsubscribe(); };
  }, []);
  async function saveName() {
    const clean = name.trim().slice(0, 40);
    if (!clean) return;
    setBusy(true); setError("");
    try {
      if (profile) {
        const next = { ...profile, displayName: clean };
        if (firebaseConfigured) await savePlayerProfile(next);
        setProfile(next);
      } else {
        localStorage.setItem("churchfriendlies.accountName", clean);
        window.location.reload();
      }
      dialog.current?.close();
    } catch { setError("Could not save your name. Please try again."); }
    finally { setBusy(false); }
  }
  async function login() {
    setBusy(true); setError("");
    try { await googleAccount(); await restoreAccount(false); }
    catch (e) {
      const credential = googleConflict(e);
      if (credential) { setConflict(credential); setError("This Google account already exists. Switching opens its progress. Your current guest XP will remain on the guest account."); }
      else setError("Google sign-in could not be completed. Check your connection and sign-in settings.");
    } finally { setBusy(false); }
  }
  async function switchAccount() {
    if (!conflict) return;
    setBusy(true);
    try { await switchGoogle(conflict); await restoreAccount(true); }
    catch { setError("Could not switch accounts. Please try again."); }
    finally { setBusy(false); }
  }
  return <>
  <dialog ref={dialog} className="account-dialog" onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-black">Player profile</h2>
        <button className="account-button" onClick={() => dialog.current?.close()} aria-label="Close profile">✕</button></div>
      <form className="grid gap-2" onSubmit={e => { e.preventDefault(); void saveName(); }}>
        <label htmlFor="account-name" className="font-bold">Player name</label>
        <input id="account-name" className="admin-input" maxLength={40} value={name} onChange={e => setName(e.target.value)} required />
        <button className="invite-action" disabled={busy || !name.trim()}>Save name</button>
      </form>
      {firebaseConfigured && !google && <button className="account-button" disabled={busy} onClick={() => void login()}>Continue with Google</button>}
      {google && <p>Connected to Google</p>}
      {conflict && <button className="invite-action" disabled={busy} onClick={() => void switchAccount()}>Switch to existing account</button>}
      {error && <p role="alert">{error}</p>}
    </div>
  </dialog></>;
}
