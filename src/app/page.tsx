"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, MotionConfig } from "framer-motion";
import { useEffect, useState } from "react";
import ProfileSetup from "@/components/ProfileSetup";
import MyDenominationRank from "@/components/MyDenominationRank";
import HomeHero from "@/components/HomeHero";
import ShareInvite from "@/components/ShareInvite";
import { PlayerCard } from "@/components/AccountCenter";
import InfoButton from "@/components/InfoButton";
import BrandMark from "@/components/BrandMark";
import { ReferralButton } from "@/components/ReferralCenter";
import { trackEvent } from "@/lib/analytics";
import { profileLocation, useProfile, type Profile } from "@/lib/profile";
import { firebaseConfigured } from "@/lib/firebase";
import { savePlayerProfile } from "@/lib/player-profile";
import { customDenomination, resolveDenomination } from "@/lib/denominations";

export default function Home() {
  const router = useRouter();
  const { profile, setProfile, loaded } = useProfile();
  const [editing, setEditing] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [invite, setInvite] = useState<Profile | null>(null);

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
      {!profile || editing ? <HomeHero /> : <header className="dashboard-brand"><BrandMark size={34} /><h1>Church Friendlies</h1></header>}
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
        <PlayerCard name={profile.displayName} />
        <div className="referral-strip"><span>Invite new players for XP</span><ReferralButton /></div>
        <section className="daily-feature" aria-label="Daily Faith Challenge">
          <div className="daily-heading"><span className="daily-mark" aria-hidden>✦</span><span>Daily challenge</span>
            <InfoButton title="Daily Faith Challenge">Play five Bible questions for a bonus of 15 XP. Everyone gets the same set, which refreshes at 00:00 UTC. One scored attempt is available each day.</InfoButton>
          </div>
          <Link href="/daily" className="daily-link"><span>Play today’s challenge</span><span aria-hidden>→</span></Link>
        </section>
        <section data-scroll-reveal className="church-panel">
          <div className="church-symbol" aria-hidden>✦</div>
          <div className="min-w-0 flex-1">
            <p className="panel-label">Playing for</p>
            <h2 className="truncate text-xl font-black">{profile.denomAbbr}</h2>
            <p className="truncate text-sm text-slate-500">{profileLocation(profile)}</p>
          </div>
          <div className="church-actions"><button onClick={() => setEditing(true)} className="invite-trigger">Change</button>
            <ShareInvite profile={profile} onProfileChange={save} /></div>
        </section>
        <MyDenominationRank profile={profile} />
        <section data-scroll-reveal aria-labelledby="game-heading" className="game-section">
          <div className="section-heading">
            <h2 id="game-heading">Choose a game</h2>
            <InfoButton title="Game modes">Each game has five questions. Correct answers earn church points and individual XP when you finish the round.</InfoButton>
          </div>
          <div className="mode-grid">
            <ModeCard href="/solo" icon="book" title="Solo Walk" desc="Test your Bible knowledge in a timed quiz." />
            <ModeCard href="/battle" icon="rivals" title="Church Friendlies Battle" desc="Answer the same questions as a player from another church." />
          </div>
        </section>
      </>}
    </div>
  </MotionConfig>;
}

function ModeCard({ href, icon, title, desc }: { href: string; icon: "book" | "rivals"; title: string; desc: string }) {
  return <motion.div whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 340, damping: 24 }}>
    <Link href={href} className={`mode-card mode-${icon}`}>
      <span className="mode-icon" aria-hidden>
        {icon === "book" ? <svg viewBox="0 0 32 32" fill="none"><path d="M16 9c-4-3-8-4-13-2v17c5-2 9-1 13 2 4-3 8-4 13-2V7c-5-2-9-1-13 2Zm0 0v17" /></svg>
          : <svg viewBox="0 0 32 32" fill="none"><circle cx="10" cy="11" r="4"/><circle cx="23" cy="11" r="4"/><path d="M2 26v-3c0-4 3-7 8-7s8 3 8 7v3m2-10c5 0 9 3 9 7v3"/></svg>}
      </span>
      <span className="min-w-0 flex-1"><strong>{title}</strong><span className="mode-description">{desc}</span></span>
      <span className="mode-arrow" aria-hidden>↗</span>
    </Link>
  </motion.div>;
}

