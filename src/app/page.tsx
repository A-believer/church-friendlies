"use client";

import Link from "next/link";
import TrailArt from "@/components/TrailArt";
import { useRouter } from "next/navigation";
import { motion, MotionConfig } from "framer-motion";
import { useEffect, useState } from "react";
import ProfileSetup from "@/components/ProfileSetup";
import MyDenominationRank from "@/components/MyDenominationRank";
import HomeHero from "@/components/HomeHero";
import GameModeArt from "@/components/GameModeArt";
import LearningGoals from "@/components/LearningGoals";
import QuestionReviewShortcut from "@/components/QuestionReviewShortcut";
import HomeNextAction from "@/components/HomeNextAction";
import { PlayerCard } from "@/components/AccountCenter";
import InfoButton from "@/components/InfoButton";
import { SupportCard } from "@/components/AppSupport";
import { trackEvent } from "@/lib/analytics";
import { useProfile, type Profile } from "@/lib/profile";
import { ensureSignedIn, firebaseConfigured } from "@/lib/firebase";
import { savePlayerProfile } from "@/lib/player-profile";
import { customDenomination, resolveDenomination } from "@/lib/denominations";
import GuestProgressReminder from "@/components/GuestProgressReminder";
import { useLanguage } from "@/components/LanguageProvider";

export default function Home() {
  const { t } = useLanguage();
  const router = useRouter();
  const { profile, setProfile, loaded } = useProfile();
  const [editing, setEditing] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [invite, setInvite] = useState<Profile | null>(null);
  const [denomNotice, setDenomNotice] = useState("");
  const [denomError, setDenomError] = useState("");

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

  useEffect(() => {
    if (!loaded || !profile || !firebaseConfigured) return;
    let active = true;
    void ensureSignedIn().then(async user => {
      const response = await fetch("/api/denomination-change", { headers: { Authorization: `Bearer ${await user.getIdToken()}` }, cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json() as { profile?: Profile | null };
      const remote = data.profile;
      if (active && remote && remote.denomKey !== profile.denomKey) setProfile({ ...remote, displayName: profile.displayName ?? remote.displayName });
    }).catch(() => {});
    return () => { active = false; };
  }, [loaded, profile, setProfile]);

  function clearInvite() {
    setInvite(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has("church")) {
      url.searchParams.delete("church");
      window.history.replaceState(null, "", url);
    }
  }

  const save = async (p: Profile) => {
    if (profile && profile.denomKey !== p.denomKey && firebaseConfigured) {
      const confirmed = window.confirm(`Request a change from ${profile.denomName} to ${p.denomName}? Your previous church’s points will stay with ${profile.denomName} and will not move to ${p.denomName}.`);
      if (!confirmed) return;
      setDenomError(""); setDenomNotice("Sending your denomination change request…");
      try {
        const user = await ensureSignedIn();
        const response = await fetch("/api/denomination-change", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
          body: JSON.stringify({ toKey: p.denomKey, toName: p.denomName, toAbbr: p.denomAbbr, country: p.country, displayName: p.displayName ?? profile.displayName ?? "Player" }) });
        const result = await response.json() as { status?: string; error?: string };
        if (!response.ok) throw new Error(result.error || "Could not send your request.");
        if (result.status === "approved") {
          void trackEvent("player_profile_saved"); setProfile(p); setEditing(false); clearInvite(); setDenomNotice("Your denomination was updated. Any previous church points remain with your former church.");
        } else if (result.status === "pending") {
          setEditing(false); clearInvite(); setDenomNotice("Your change request was sent to the admin team. Your current church remains active until it is approved.");
        } else setDenomNotice("You already play for this denomination.");
      } catch (cause) { setDenomNotice(""); setDenomError(cause instanceof Error ? cause.message : "Could not send your request."); }
      return;
    }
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
      {editing && (
        <ProfileSetup initial={invite ?? profile} onSave={save}
          onCancel={() => { setEditing(false); clearInvite(); }} />
      )}
      {!editing && <HomeNextAction />}
      {!editing && profile && <GuestProgressReminder />}
      {denomNotice && <p className="denomination-change-notice" role="status">{denomNotice}</p>}
      {denomError && <p className="denomination-change-notice error" role="alert">{denomError}</p>}
      {!profile && !editing ? <section id="game-modes" aria-labelledby="game-heading" className="home-games">
        <div className="section-heading">
          <h2 id="game-heading">Try a round first</h2>
          <p className="text-sm text-slate-600">Play solo or take today’s challenge as a guest. You can add your name and church after your round.</p>
        </div>
        <p className="rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-950">
          <strong>{t("New here?")}</strong> {t("Start with the Daily challenge, then decide whether to add your name and church. A round is five questions, and you can play without creating an account.")}
        </p>
        <div className="home-game-grid">
          <ModeCard href="/daily" icon="daily" title="Daily challenge" description="Play today’s five questions." />
          <ModeCard href="/solo" icon="book" title="Solo Walk" description="Practice at your own pace." />
        </div>
      </section> : null}
      {profile && !editing && <>
        {syncError && <p role="alert" className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900">
          Your profile is saved on this device. Cloud sync failed.{" "}
          <button className="font-bold underline" onClick={() => save(profile)}>Retry</button>
        </p>}
        <LearningGoals />
        <QuestionReviewShortcut />
        <section id="game-modes" aria-labelledby="game-heading" className="home-games">
          <div className="section-heading">
            <h2 id="game-heading">Choose a game</h2>
            <InfoButton title="Game modes">Quiz rounds include five questions. Party mode brings up to nine friends together for Quickfire, team play and a race for the crown. Story Mode lets you explore illustrated Bible chapters and build mastery.</InfoButton>
          </div>
          <div className="home-game-grid">
            <ModeCard href="/daily" icon="daily" title="Daily challenge" description="Play today’s five questions." />
            <ModeCard href="/solo" icon="book" title="Solo Walk" description="Practice at your own pace." />
            <ModeCard href="/battle" icon="rivals" title="Church Battle" description="Challenge a friend or find a player." />
            <ModeCard href="/party" icon="party" title="Party mode" description="Gather your friends for Quickfire, Team Rally and a race for the crown." />
            <ModeCard href="/story" icon="trails" title="Scripture Trails" description="Explore illustrated Bible stories and unlock your next lesson." />
          </div>
        </section>
        <MyDenominationRank profile={profile} />
      </>}
      <SupportCard />
    </div>
  </MotionConfig>;
}

function ModeCard({ href, icon, title, description }: { href: string; icon: "daily" | "book" | "rivals" | "party" | "trails"; title: string; description: string }) {
  return <motion.div whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 340, damping: 24 }}>
    <Link href={href} className={`home-game-tile tile-${icon}`}>
      {icon === "trails" ? <TrailArt kind="trails" /> : <GameModeArt mode={icon} />}
      <span className="game-tile-copy"><strong>{title}</strong><span>{description}</span></span>
      <span className="mode-arrow" aria-hidden>↗</span>
    </Link>
  </motion.div>;
}

