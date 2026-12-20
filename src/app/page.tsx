"use client";

import Link from "next/link";
import { useState } from "react";
import ProfileSetup from "@/components/ProfileSetup";
import { Logo } from "@/components/TopBar";
import { profileLocation, useProfile } from "@/lib/profile";
import { firebaseConfigured } from "@/lib/firebase";
import { savePlayerProfile } from "@/lib/player-profile";
import type { Profile } from "@/lib/profile";

export default function Home() {
  const { profile, setProfile, loaded } = useProfile();
  const [editing, setEditing] = useState(false);
  const [syncError, setSyncError] = useState(false);

  const save = (p: Profile) => {
    setProfile(p);
    setEditing(false);
    setSyncError(false);
    if (firebaseConfigured) savePlayerProfile(p).catch(() => setSyncError(true));
  };

  if (!loaded) return null;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="mt-4 flex flex-col items-center text-center">
        <Logo />
        <p className="mt-2 text-sm font-semibold text-slate-500">
          Bible quiz battles · Church vs Church 🙌
        </p>
      </div>

      {!profile || editing ? (
        <ProfileSetup
          initial={profile}
          onSave={save}
          onCancel={profile ? () => setEditing(false) : undefined}
        />
      ) : (
        <>
          {syncError && <p role="alert" className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900">
            Your profile is saved on this device. Cloud sync failed.{" "}
            <button className="font-bold underline" onClick={() => save(profile)}>Retry</button>
          </p>}
          <div className="flex items-center justify-between rounded-3xl bg-indigo-600 p-4 text-white shadow-lg shadow-indigo-200">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">Playing for</p>
              <p className="truncate text-lg font-extrabold">⛪ {profile.denomAbbr}</p>
              <p className="truncate text-xs text-indigo-100">📍 {profileLocation(profile)}</p>
            </div>
            <button
              onClick={() => setEditing(true)}
              className="shrink-0 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold active:scale-95"
            >
              Change
            </button>
          </div>

          <div className="grid gap-3">
            <ModeCard
              href="/solo"
              emoji="🙏"
              title="Solo Walk"
              desc="5 timed questions, just you and the Word."
              cls="bg-white text-slate-800 ring-1 ring-slate-100"
            />
            <ModeCard
              href="/battle"
              emoji="⚔️"
              title="Church Friendlies Battle"
              desc="Get paired with a believer anywhere in the world. Same questions, same clock."
              cls="bg-amber-400 text-indigo-950"
            />
          </div>

          <div className="mt-auto rounded-2xl bg-white/70 p-4 text-xs text-slate-500 ring-1 ring-slate-100">
            <p className="font-bold text-slate-600">How scoring works</p>
            <p className="mt-1">
              Every correct answer earns 1 point for your church. Your church’s position appears after each game.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function ModeCard({ href, emoji, title, desc, cls }: { href: string; emoji: string; title: string; desc: string; cls: string }) {
  return (
    <Link href={href} className={`flex items-center gap-4 rounded-3xl p-4 shadow-sm transition active:scale-[0.98] ${cls}`}>
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-black/5 text-3xl">{emoji}</span>
      <span>
        <span className="block text-lg font-extrabold">{title}</span>
        <span className="block text-sm opacity-75">{desc}</span>
      </span>
    </Link>
  );
}
