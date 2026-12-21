"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, MotionConfig } from "framer-motion";
import { useEffect, useState } from "react";
import ProfileSetup from "@/components/ProfileSetup";
import MyDenominationRank from "@/components/MyDenominationRank";
import HomeHero from "@/components/HomeHero";
import { PlayerCard } from "@/components/AccountCenter";
import InfoButton from "@/components/InfoButton";
import { openReferrals } from "@/components/ReferralCenter";
import { trackEvent } from "@/lib/analytics";
import { useProfile, type Profile } from "@/lib/profile";
import { ensureSignedIn, firebaseConfigured } from "@/lib/firebase";
import { savePlayerProfile } from "@/lib/player-profile";
import { customDenomination, resolveDenomination } from "@/lib/denominations";

export default function Home() {
  const router = useRouter();
  const { profile, setProfile, loaded } = useProfile();
  const [editing, setEditing] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [invite, setInvite] = useState<Profile | null>(null);

  useEffect(() => {
    if (!firebaseConfigured || !profile?.displayName || editing) return;
    let active = true;
    void ensureSignedIn().then(user => {
      if (!active) return;
      const key = "churchfriendlies.referralPrompt." + user.uid;
      try {
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "shown");
        openReferrals();
      } catch { /* Storage may be unavailable. */ }
    }).catch(() => {});
    return () => { active = false; };
  }, [profile?.displayName, editing]);

  useEffect(() => {
    // Restore the requested edit screen from the browser URL on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (new URLSearchParams(window.location.search).get("edit") === "1") setEditing(true);
    const name = new URLSearchParams(window.location.search).get("church")?.trim().slice(0, 60);
    if (!name || name.length < 2) return;
    const d = resolveDenomination(name) ?? customDenomination(name);
    // The recipient chooses whether to save the invited denomination.
    setInvite({ denomKey: d.key, denomName: d.name, denomAbbr: d.abbr, country: "Unknown" });
  }, []);

  function clearInvite() {
    setInvite(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has("church")) {
      url.searchParams.delete("church");
      window.history.replaceState(null, "", url);
    }
  }

  const save = (p: Profile) => {
    void trackEvent("player_profile_saved");
    setProfile(p);
    setEditing(false);
    clearInvite();
    setSyncError(false);
    if (firebaseConfigured) savePlayerProfile(p).catch(() => setSyncError(true));
    const challenge = new URLSearchParams(window.location.search).get("challenge");
    if (challenge && /^[A-Za-z0-9]{20}$/.test(challenge)) router.push(`/challenge/${challenge}`);
  };

  if (!loaded) return null;

  return <MotionConfig reducedMotion="user">
    <div className="home-page">
      {!profile || editing ? <HomeHero /> : <PlayerCard profile={profile} onEdit={() => setEditing(true)} />}
      {invite && profile && !editing && <div className="invite-notice">
        <p>A friend invited you to play for <strong>{invite.denomName}</strong>.</p>
        <div className="flex flex-wrap gap-2">
          <button className="invite-action" onClick={() => setEditing(true)}>Review church</button>
          <button className="invite-trigger" onClick={clearInvite}>Dismiss</button>
        </div>
      </div>}
      {!profile || editing ? (
        <ProfileSetup initial={invite ?? profile} onSave={save}
          onCancel={profile ? () => { setEditing(false); clearInvite(); } : undefined} />
      ) : <>
        {syncError && <p role="alert" className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900">
          Your profile is saved on this device. Cloud sync failed.{" "}
          <button className="font-bold underline" onClick={() => save(profile)}>Retry</button>
        </p>}
        <section aria-labelledby="game-heading" className="home-games">
          <div className="section-heading">
            <h2 id="game-heading">Choose a game</h2>
            <InfoButton title="Game modes">Each game has five questions. Correct answers earn church points and individual XP when you finish the round.</InfoButton>
          </div>
          <div className="home-game-grid">
            <ModeCard href="/daily" icon="daily" title="Daily challenge" />
            <ModeCard href="/solo" icon="book" title="Solo Walk" />
            <ModeCard href="/battle" icon="rivals" title="Church Battle" />
          </div>
        </section>
        <MyDenominationRank profile={profile} />
      </>}
    </div>
  </MotionConfig>;
}

function ModeCard({ href, icon, title }: { href: string; icon: "daily" | "book" | "rivals"; title: string }) {
  return <motion.div whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 340, damping: 24 }}>
    <Link href={href} className={`home-game-tile tile-${icon}`}>
      <span className="mode-icon" aria-hidden>
        {icon === "daily" ? <svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="12"/><path d="M16 8v8l5 3M11 2h10"/></svg>
          : icon === "book" ? <svg viewBox="0 0 32 32" fill="none"><path d="M16 9c-4-3-8-4-13-2v17c5-2 9-1 13 2 4-3 8-4 13-2V7c-5-2-9-1-13 2Zm0 0v17" /></svg>
          : <svg viewBox="0 0 32 32" fill="none"><circle cx="10" cy="11" r="4"/><circle cx="23" cy="11" r="4"/><path d="M2 26v-3c0-4 3-7 8-7s8 3 8 7v3m2-10c5 0 9 3 9 7v3"/></svg>}
      </span>
      <strong>{title}</strong>
      <span className="mode-arrow" aria-hidden>↗</span>
    </Link>
  </motion.div>;
}

