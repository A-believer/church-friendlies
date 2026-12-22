"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { doc, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";
import { acceptChallenge, cancelChallenge, validChallengeId, type Challenge } from "@/lib/challenges";
import { ensureSignedIn, firebaseConfigured, getFirebase } from "@/lib/firebase";
import { useProfile } from "@/lib/profile";
import { savePlayerProfile } from "@/lib/player-profile";
import TopBar from "./TopBar";
import FeatureBanner from "./FeatureBanner";
import { LEVEL_INFO } from "@/lib/questions";
import { DIFFICULTY_UNLOCK } from "@/lib/game-unlocks";
import { usePlayerLevel } from "@/lib/use-player-level";
import GameMenuLink from "./GameMenuLink";
import SectionArt from "./SectionArt";

export default function ChallengeScreen({ id }: { id: string }) {
  const router = useRouter();
  const player = usePlayerLevel();
  const { profile, setProfile, loaded } = useProfile();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [uid, setUid] = useState("");
  const [name, setName] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const valid = validChallengeId(id);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!valid || !firebaseConfigured || !loaded || !profile) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    ensureSignedIn().then(user => {
      if (!active) return;
      setUid(user.uid);
      unsubscribe = onSnapshot(doc(getFirebase().db, "challenges", id), snap => {
        if (!active) return;
        if (!snap.exists()) { setError("This challenge could not be found."); return; }
        const data = snap.data() as Challenge;
        setChallenge(data);
        if (data.status === "active" && (data.hostUid === user.uid || data.guestUid === user.uid)) {
          router.replace(`/battle?match=${id}`);
        }
      }, () => setError("Could not load this challenge. Check your connection."));
    }).catch(() => { if (active) setError("Could not sign in for this challenge."); });
    return () => { active = false; unsubscribe?.(); };
  }, [id, valid, loaded, profile, router]);

  async function join() {
    const displayName = (name ?? profile?.displayName ?? "").trim();
    if (!profile || !displayName) return;
    setBusy(true); setError("");
    try {
      const player = { ...profile, displayName };
      await acceptChallenge(id, player);
      setProfile(player);
      void savePlayerProfile(player).catch(() => {});
      router.replace(`/battle?match=${id}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not join the challenge."); }
    finally { setBusy(false); }
  }

  async function cancel() {
    setBusy(true);
    try { await cancelChallenge(id); router.replace("/"); }
    catch { setError("Could not cancel the challenge."); }
    finally { setBusy(false); }
  }

  const expired = challenge?.createdAt && now >= challenge.createdAt.toMillis() + 86_400_000;
  const locked = challenge && player.level < DIFFICULTY_UNLOCK[challenge.level];
  return <div className="grid gap-4">
    <TopBar title="Friendly duel" />
    {!valid && <p role="alert">This challenge link is invalid.</p>}
    {!firebaseConfigured && <p role="alert">Online challenges are unavailable until Firebase is configured.</p>}
    {valid && loaded && !profile && <section className="admin-panel grid gap-3">
      <h2 className="text-xl font-black">Set up your player profile</h2>
      <div className="section-title"><SectionArt kind="profile" /><p>Choose your church to join your friend’s challenge.</p></div>
      <Link className="invite-action" href={`/?challenge=${id}`}>Set up and continue</Link>
    </section>}
    {error && <p className="admin-error" role="alert">{error}</p>}
    {profile && valid && firebaseConfigured && !challenge && !error && <p role="status">Loading challenge…</p>}
    {challenge && <FeatureBanner kind="rivals"><p className="feature-eyebrow">Friendly duel</p>
      <h2 className="text-2xl font-black">{uid === challenge.hostUid ? "Your friend challenge" : `${challenge.host.displayName} challenged you`}</h2>
    </FeatureBanner>}
    {challenge && <section className="admin-panel grid gap-4">
      <div className="section-title"><SectionArt kind="quiz" />
        <p>{challenge.host.denomName} · {LEVEL_INFO[challenge.level]?.name} · 5 questions</p></div>
      {challenge.kind === "friendly" && <p className="admin-note">Both players confirm before the quiz starts. Friendly duels do not change church rankings.</p>}
      {challenge.status === "cancelled" || expired ? <p>This challenge is no longer available.</p>
        : challenge.status === "active" ? <p>This challenge has already started.</p>
        : uid === challenge.hostUid ? <>
          <p role="status">Waiting for a friend to open this link and join.</p>
          <button className="admin-button" disabled={busy} onClick={() => void cancel()}>Cancel challenge</button>
        </> : <form className="grid gap-3" onSubmit={e => { e.preventDefault(); void join(); }}>
            <label className="admin-filter">Your player name
              <input className="admin-input" value={name ?? profile?.displayName ?? ""} maxLength={40} required
                onChange={e => setName(e.target.value)} />
            </label>
            <p className="admin-note">Playing for {profile?.denomName}. Your name and church will be shown to your opponent.</p>
            {locked && <><p className="admin-note">Reach player level {DIFFICULTY_UNLOCK[challenge.level]} to play this difficulty.</p>
              <GameMenuLink /></>}
            <button className="admin-primary" disabled={busy || !player.ready || Boolean(locked)}>Accept challenge</button>
          </form>}
    </section>}
  </div>;
}
