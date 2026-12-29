"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { onAuthStateChanged, signOut, type OAuthCredential } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { ensureSignedIn, firebaseConfigured, getFirebase } from "@/lib/firebase";
import { googleAccount, googleConflict, restoreAccount, switchGoogle } from "@/lib/account";
import { useProfile } from "@/lib/profile";
import { savePlayerProfile } from "@/lib/player-profile";
import { xpProgress } from "@/lib/player-xp";
import { trackEvent } from "@/lib/analytics";
import { motion, useReducedMotion } from "framer-motion";
import type { Profile } from "@/lib/profile";
import BrandMark from "./BrandMark";
import { DonateButton } from "./AppSupport";
import { openReferrals } from "./ReferralCenter";
import { acknowledgeSimplifiedId, initializeProfileId, resumeWithProfileId, rotateRecoveryKey } from "@/lib/profile-id";
import { normalizeGamerId, validGamerId } from "@/lib/gamer-id";

export function openAccount() { window.location.assign("/account"); }
export function openResume() { window.location.assign("/account?mode=resume"); }

export function PlayerCard({ profile, onEdit }: { profile: Profile; onEdit: () => void }) {
  const reduced = useReducedMotion();
  const menu = useRef<HTMLDetailsElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [xp, setXp] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => { if (!menu.current?.contains(event.target as Node)) { menu.current?.removeAttribute("open"); setMenuOpen(false); } };
    const closeOnBlur = (event: FocusEvent) => { if (!menu.current?.contains(event.relatedTarget as Node | null)) { menu.current?.removeAttribute("open"); setMenuOpen(false); } };
    document.addEventListener("pointerdown", closeOutside);
    menu.current?.addEventListener("focusout", closeOnBlur);
    return () => { document.removeEventListener("pointerdown", closeOutside); menu.current?.removeEventListener("focusout", closeOnBlur); };
  }, []);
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
  function select(action: () => void) {
    if (menu.current) menu.current.open = false;
    setMenuOpen(false);
    action();
  }
  function toggleMenu() {
    const next = !menuOpen;
    if (menu.current) menu.current.open = next;
    setMenuOpen(next);
  }
  return <header className="home-header">
    <div className="home-brand"><BrandMark size={30} /><h1>Church Friendlies</h1><DonateButton /></div>
    <div className="home-player">
      <div className="player-badge" aria-hidden>✦</div>
      <div className="player-details">
      <div className="player-heading"><button className="player-name" aria-expanded={menuOpen} aria-controls="player-menu-items" onClick={toggleMenu}>{profile.displayName || "Player"}</button><span>{profile.denomAbbr}</span></div>
      <button className="player-xp-button" aria-label="Open XP and profile menu" aria-expanded={menuOpen} aria-controls="player-menu-items" onClick={toggleMenu}><span className="xp-track" role="progressbar" aria-label="Level progress" aria-valuemin={0}
        aria-valuemax={100} aria-valuenow={Math.round(p.fraction * 100)}>
        <motion.span key={p.level} initial={reduced ? false : { width: "0%" }}
          animate={{ width: (p.fraction * 100) + "%" }} transition={{ duration: reduced ? 0 : .9, ease: "easeOut" }} />
      </span>
      <small>{ready ? p.xp.toLocaleString() + " XP" + (p.maxed ? " · Max level" : "") : "XP syncing"}</small>
      </button>
      </div>
      <details ref={menu} className="player-menu" onToggle={event => setMenuOpen(event.currentTarget.open)}>
        <summary aria-label={"Level " + p.level + " and player menu"} aria-expanded={menuOpen}>Level {p.level}</summary>
        <div id="player-menu-items" className="player-menu-items">
          <button onClick={() => select(openAccount)}>Player profile</button>
          <button onClick={() => select(onEdit)}>Change denomination</button>
          {firebaseConfigured && <button onClick={() => select(openReferrals)}>Share ID & earn XP</button>}
          <button onClick={() => select(() => {
            if (firebaseConfigured) void signOut(getFirebase().auth).finally(() => window.location.assign("/"));
            else window.location.assign("/");
          })}>Sign out</button>
        </div>
      </details>
    </div>
  </header>;
}

export default function AccountCenter() {
  const pathname = usePathname();
  const pageMode = pathname === "/account";
  const { profile, loaded, setProfile } = useProfile();
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [google, setGoogle] = useState(false);
  const [conflict, setConflict] = useState<OAuthCredential | null>(null);
  const [profileId, setProfileId] = useState("");
  const [recoveryKey, setRecoveryKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [resume, setResume] = useState(false);
  const [enteredId, setEnteredId] = useState("");
  const [enteredKey, setEnteredKey] = useState("");
  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState("");
  useEffect(() => {
    const open = () => { setName(profile?.displayName ?? ""); setError(""); setStatus(""); setConflict(null);
      setResume(false); setShowKey(false); if (!pageMode && !dialog.current?.open) dialog.current?.showModal(); };
    window.addEventListener("open-player-account", open);
    const openResumeDialog = () => { open(); setResume(true); setEnteredId(""); setEnteredKey(""); };
    window.addEventListener("open-resume-profile", openResumeDialog);
    if (pageMode) {
      const resumeMode = new URLSearchParams(window.location.search).get("mode") === "resume";
      setResume(resumeMode);
      setEnteredId(""); setEnteredKey(""); setError(""); setStatus("");
    } else if (loaded && profile && !profile.displayName) open();
    return () => { window.removeEventListener("open-player-account", open); window.removeEventListener("open-resume-profile", openResumeDialog); };
  }, [loaded, profile, pageMode]);
  useEffect(() => {
    if (!firebaseConfigured) return;
    let active = true;
    let generation = 0;
    const unsubscribe = onAuthStateChanged(getFirebase().auth, user => {
      const current = ++generation;
      if (!user) return;
      setProfileId(""); setRecoveryKey("");
      void initializeProfileId().then(result => {
        if (!active || current !== generation) return;
        setProfileId(result.id); setRecoveryKey(result.key ?? "");
        const marker = "churchfriendlies.profileIdNotified." + user.uid;
        if (result.simplified) {
          setNotice("Your profile ID is now easier to remember. Your previous ID still works.");
        } else if ((result.assigned || result.key) && !localStorage.getItem(marker)) {
          localStorage.setItem(marker, "shown");
          setNotice("Your profile ID is ready. Open your player profile to save your private recovery key for other devices.");
        }
      }).catch(() => {
        if (active && current === generation) setNotice("Your profile ID could not sync. Open your player profile to retry.");
      });
    });
    void ensureSignedIn().catch(() => {});
    return () => { active = false; unsubscribe(); };
  }, []);
  useEffect(() => {
    if (!firebaseConfigured) return;
    let stop: (() => void) | undefined;
    let previous: number | undefined;
    let previousReferrals: number | undefined;
    let previousXp: number | undefined;
    const unsubscribe = onAuthStateChanged(getFirebase().auth, u => {
      setGoogle(Boolean(u?.providerData.some(p => p.providerId === "google.com")));
      stop?.(); previous = undefined; previousReferrals = undefined; previousXp = undefined;
      if (u) stop = onSnapshot(doc(getFirebase().db, "playerXp", u.uid), snap => {
        const xp = Number(snap.data()?.xp ?? 0);
        const level = xpProgress(xp).level;
        const referrals = Number(snap.data()?.referrals ?? 0);
        if (previousReferrals !== undefined && referrals > previousReferrals) {
          if (previousXp !== undefined && xp > previousXp)
            window.dispatchEvent(new CustomEvent("player-xp-earned", { detail: xp - previousXp }));
          void trackEvent("referral_completed", { count: referrals - previousReferrals });
        }
        previousReferrals = referrals;
        previousXp = xp;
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
      if (pageMode) window.location.assign("/");
      else dialog.current?.close();
    } catch { setError("Could not save your name. Please try again."); }
    finally { setBusy(false); }
  }
  async function login() {
    setBusy(true); setError("");
    try { await googleAccount(); await restoreAccount(false); }
    catch (e) {
      const credential = googleConflict(e);
      if (credential) { setConflict(credential); setError("This Google account already exists. Switching opens its progress. Your current guest XP will remain on the guest account."); }
      else if ((e as { code?: string })?.code === "auth/popup-closed-by-user") setError("Google sign-in was closed before it finished. Try again when you’re ready.");
      else if ((e as { code?: string })?.code === "auth/popup-blocked") setError("Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.");
      else setError("Google sign-in could not be completed. Check your connection and try again.");
    } finally { setBusy(false); }
  }
  async function switchAccount() {
    if (!conflict) return;
    setBusy(true);
    try { await switchGoogle(conflict); await restoreAccount(true); }
    catch { setError("Could not switch accounts. Please try again."); }
    finally { setBusy(false); }
  }
  async function resumeAccount() {
    setBusy(true); setError("");
    try {
      await resumeWithProfileId(normalizeGamerId(enteredId), enteredKey.trim());
      await restoreAccount(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not resume your profile."); }
    finally { setBusy(false); }
  }
  async function renewKey() {
    if (!window.confirm("Creating a new recovery key immediately invalidates your previous key. Continue?")) return;
    setBusy(true); setError(""); setStatus("");
    try {
      const result = await rotateRecoveryKey();
      setProfileId(result.id); setRecoveryKey(result.key ?? ""); setShowKey(true);
      setStatus("New recovery key created. Save it somewhere private. Previous keys no longer work.");
    } catch { setError("Could not create a recovery key. Please try again."); }
    finally { setBusy(false); }
  }
  async function retryProfileId() {
    setBusy(true); setError("");
    try {
      const result = await initializeProfileId();
      setProfileId(result.id); setRecoveryKey(result.key ?? ""); setNotice("");
      setStatus("Your profile ID is ready.");
    } catch { setError("Could not sync your profile ID. Please try again."); }
    finally { setBusy(false); }
  }
  async function copyCredentials() {
    try {
      await navigator.clipboard.writeText(`Profile ID: ${profileId}\nRecovery key: ${recoveryKey}`);
      setStatus("Profile ID and recovery key copied. Keep them private.");
    } catch { setShowKey(true); setStatus("Select and copy the displayed recovery key."); }
  }
  function dismissNotice() {
    if (notice.startsWith("Your profile ID is now easier")) void acknowledgeSimplifiedId().catch(() => {});
    setNotice("");
  }
  return <>
  {notice && !pathname.startsWith("/story/book/") && <div className="account-notice-banner" role="status">
    <span>{notice}</span>
    <button className="account-button" onClick={() => { dismissNotice(); openAccount(); }}>Player profile</button>
    <button className="account-button" onClick={dismissNotice} aria-label="Dismiss profile notice">×</button>
  </div>}
  <dialog ref={dialog} aria-labelledby="player-profile-title" className={`account-dialog${pageMode ? " account-page-panel" : ""}`} open={pageMode || undefined} onClose={() => { setEnteredKey(""); setShowKey(false); }}
    onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-3"><div><p className="admin-eyebrow">Account & progress</p><h1 id="player-profile-title" className="text-xl font-black">Player profile</h1></div>
        {pageMode ? <a className="account-button" href="/">Back to game</a> : <button className="account-button" onClick={() => dialog.current?.close()} aria-label="Close profile">✕</button>}</div>
      {firebaseConfigured && !resume && <p className="text-sm">Your progress is saved automatically on this device. Link Google to restore it easily on another device; the profile ID and recovery key are an optional backup.</p>}
      {firebaseConfigured && resume ? <form className="grid gap-2" onSubmit={e => { e.preventDefault(); void resumeAccount(); }}>
        <p>Enter your profile ID and private recovery key to open saved progress on this device. Your current profile will remain separate.</p>
        <label htmlFor="resume-id">Profile ID</label>
        <input id="resume-id" className="admin-input" value={enteredId} maxLength={15} placeholder="e.g. MINT-DOVE-482"
          onChange={e => setEnteredId(normalizeGamerId(e.target.value))} autoComplete="username" required />
        <label htmlFor="resume-key">Private recovery key</label>
        <input id="resume-key" className="admin-input" type={showKey ? "text" : "password"} value={enteredKey} maxLength={43}
          onChange={e => setEnteredKey(e.target.value)} autoComplete="current-password" required />
        <button type="button" className="account-button justify-self-start" onClick={() => setShowKey(v => !v)}>{showKey ? "Hide recovery key" : "Show recovery key"}</button>
        <button className="invite-action" disabled={busy || !validGamerId(enteredId) || enteredKey.trim().length !== 43}>Resume profile</button>
        <button type="button" className="account-button" onClick={() => { setResume(false); setError(""); }}>Back to profile</button>
      </form> : <>
      <form className="grid gap-2" onSubmit={e => { e.preventDefault(); void saveName(); }}>
        <label htmlFor="account-name" className="font-bold">Player name</label>
        <input id="account-name" className="admin-input" maxLength={40} value={name} onChange={e => setName(e.target.value)} required />
        <button className="invite-action" disabled={busy || !name.trim()}>Save name</button>
      </form>
      {firebaseConfigured && <section className="account-protection-card grid gap-2">
        <p className="admin-eyebrow">Recommended</p>
        <h2 className="font-black">Protect progress with Google</h2>
        <p className="text-sm">Link Google to this profile so you can restore this same progress on another device.</p>
        {google ? <p role="status" className="font-bold">Google is linked. Your progress is protected.</p> :
          <button className="invite-action justify-self-start" disabled={busy} onClick={() => void login()}>{busy ? "Connecting…" : "Protect progress with Google"}</button>}
      </section>}
      {firebaseConfigured && <section className="grid gap-2">
        <h2 className="font-black">Optional backup: profile ID and recovery key</h2>
        <div className="referral-id"><small>Profile ID · also your referral ID</small><strong>{profileId || "Unavailable"}</strong></div>
        {!profileId && <button className="account-button" disabled={busy} onClick={() => void retryProfileId()}>Sync profile ID</button>}
        <p className="text-sm">Save your private recovery key somewhere private to resume on another device. Share only your profile ID with friends. Replacing the key makes the old one unusable.</p>
        {recoveryKey && <>
          {showKey && <input className="admin-input" aria-label="Private recovery key" readOnly value={recoveryKey} onFocus={e => e.target.select()} />}
          <button className="account-button" onClick={() => setShowKey(!showKey)}>{showKey ? "Hide" : "Show"} recovery key</button>
          <button className="account-button" onClick={() => void copyCredentials()}>Copy profile ID and recovery key</button>
        </>}
        <button className="account-button" disabled={busy || !profileId} onClick={() => void renewKey()}>{recoveryKey ? "Replace recovery key" : "Create recovery key"}</button>
        <button className="account-button" onClick={() => { setResume(true); setError(""); setStatus(""); }}>Resume with a profile ID</button>
      </section>}
      {firebaseConfigured && <button className="account-button" onClick={() => {
        if (pageMode) window.location.assign("/?openReferrals=1");
        else { dialog.current?.close(); openReferrals(); }
      }}>Share ID & earn XP</button>}
      {google && <p>Connected to Google</p>}
      {conflict && <div className="flex flex-wrap gap-2">
        <button className="invite-action" disabled={busy} onClick={() => void switchAccount()}>{busy ? "Switching…" : "Switch to existing account"}</button>
        <button className="account-button" disabled={busy} onClick={() => { setConflict(null); setError(""); }}>Keep current progress</button>
      </div>}
      </>}
      {status && <p role="status">{status}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  </dialog></>;
}
