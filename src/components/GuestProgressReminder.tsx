"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ensureSignedIn, firebaseConfigured } from "@/lib/firebase";
import { useLanguage } from "@/components/LanguageProvider";
import { completedRoundCountForReminder } from "@/lib/progress-reminder";

const DISMISSED_KEY = "churchfriendlies.progressReminderDismissed";

export default function GuestProgressReminder() {
  const [show, setShow] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    if (!firebaseConfigured || localStorage.getItem(DISMISSED_KEY) === "yes" || completedRoundCountForReminder() < 3) return;
    let active = true;
    void ensureSignedIn().then(user => {
      if (active && !user.providerData.some(provider => provider.providerId === "google.com")) setShow(true);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  if (!show) return null;
  return <aside aria-label={t("Protect your progress")} className="flex flex-col gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-4 text-violet-950 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <h2 className="font-extrabold">{t("Keep your progress if you change devices")}</h2>
      <p className="mt-1 text-sm">{t("Your guest progress is saved on this device. Link Google from your player profile to restore it on another device.")}</p>
    </div>
    <div className="flex shrink-0 flex-wrap gap-2">
      <Link className="rounded-xl bg-violet-800 px-3 py-2 text-sm font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-900" href="/account">{t("Protect progress")}</Link>
      <button type="button" className="rounded-xl px-3 py-2 text-sm font-bold underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-900"
        onClick={() => { localStorage.setItem(DISMISSED_KEY, "yes"); setShow(false); }}>{t("Dismiss")}</button>
    </div>
  </aside>;
}
