"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { trackedBrowserId } from "@/lib/visit-tracking";

const supportUrl = "https://buymeamalt.com/@davidabolade";
const cooldown = 7 * 24 * 60 * 60 * 1000;
const promptKey = "churchfriendlies.supportPromptAt";

function trackSupportClick() {
  const browserId = trackedBrowserId();
  if (!browserId) return;
  void fetch("/api/support-click", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ browserId }), keepalive: true,
  }).catch(() => {});
}

function SupportLink() {
  return <a href={supportUrl} target="_blank" rel="noopener noreferrer"
    onClick={trackSupportClick} className="compact-button compact-primary">
    Support the app <span aria-hidden>↗</span>
  </a>;
}

export function DonateButton() {
  return <a href={supportUrl} target="_blank" rel="noopener noreferrer"
    onClick={trackSupportClick} className="header-donate">
    <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 21s-8.5-5.4-10.3-11C.1 4.8 6.6 1.1 10.5 5L12 6.5 13.5 5c3.9-3.9 10.4-.2 8.8 5C20.5 15.6 12 21 12 21Z" />
    </svg>
    Donate
  </a>;
}

export function SupportCard() {
  return <section className="support-card" aria-label="Support Church Friendlies">
    <div>
      <p className="feature-eyebrow">Support Church Friendlies</p>
      <h2>Help keep the game going</h2>
      <p>Your support helps keep Church Friendlies running and makes room for new challenges and features.</p>
    </div>
    <SupportLink />
  </section>;
}

// Show only on the home screen after sustained play, with a week between prompts.
export default function SupportPrompt() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (pathname !== "/") return;
    const timer = window.setTimeout(() => {
      try {
        if (document.querySelector("dialog[open]")) return;
        let rounds = 0;
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (!key?.startsWith("churchfriendlies.shareProgress.")) continue;
          const saved = JSON.parse(localStorage.getItem(key) ?? "{}") as { rounds?: number };
          rounds += Number.isFinite(saved.rounds) ? Math.max(0, saved.rounds ?? 0) : 0;
        }
        const last = Number(localStorage.getItem(promptKey) ?? 0);
        if (rounds < 5 || Date.now() - last < cooldown) return;
        localStorage.setItem(promptKey, String(Date.now()));
        setVisible(true);
      } catch { /* Storage is optional. */ }
    }, 1500);
    return () => { window.clearTimeout(timer); setVisible(false); };
  }, [pathname]);
  if (!visible || pathname !== "/") return null;
  return <aside className="support-prompt" aria-label="Support Church Friendlies">
    <button type="button" className="support-dismiss" aria-label="Dismiss support prompt" onClick={() => setVisible(false)}>×</button>
    <p className="feature-eyebrow">For our regular players</p>
    <h2>Enjoying Church Friendlies?</h2>
    <p>Help keep the app running and support future challenges and features.</p>
    <div className="flex flex-wrap gap-2">
      <SupportLink />
      <button type="button" className="compact-button" onClick={() => setVisible(false)}>Maybe later</button>
    </div>
  </aside>;
}
