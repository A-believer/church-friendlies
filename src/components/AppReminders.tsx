"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import TopBar from "./TopBar";
import { ensureSignedIn, firebaseConfigured, getFirebase } from "@/lib/firebase";
import type { ReminderPreferences } from "@/lib/push-reminders";
import { useLanguage } from "@/components/LanguageProvider";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const storageKey = "churchfriendlies.push";
const defaults: ReminderPreferences = { daily: true, weekly: true, encouragement: true };

async function updateSubscription(action: "save" | "disable", token: string, preferences: ReminderPreferences, language: "en" | "es" | "fr") {
  const user = await ensureSignedIn();
  const idToken = await user.getIdToken();
  const res = await fetch("/api/push-subscription", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ action, token, preferences, language, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
  });
  if (!res.ok) throw new Error("Could not save reminder settings. Please try again.");
}

async function messagingToken() {
  const key = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
  if (!firebaseConfigured || !key) throw new Error("Push reminders are not configured yet.");
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    throw new Error("Push notifications are unavailable in this browser. On iPhone, install the app and open it from your Home Screen.");
  }
  const messaging = await import("firebase/messaging");
  if (!await messaging.isSupported()) throw new Error("Push notifications are unavailable in this browser.");
  const registration = await navigator.serviceWorker.register("/push-worker.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  return messaging.getToken(messaging.getMessaging(getFirebase().app), { vapidKey: key, serviceWorkerRegistration: registration });
}

export default function AppReminders() {
  const { language, ready: languageReady } = useLanguage();
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [preferences, setPreferences] = useState(defaults);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const tokenRef = useRef("");
  const syncRef = useRef<Promise<void> | null>(null);
  useEffect(() => {
    if (!languageReady) return;
    const standalone = () => matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    const installedHandler = () => { setInstalled(true); setPrompt(null); };
    const beforeInstall = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt); };
    // Synchronize with the browser's installed display mode after mounting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInstalled(standalone());
    window.addEventListener("beforeinstallprompt", beforeInstall);
    window.addEventListener("appinstalled", installedHandler);
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null") as { token: string; preferences: ReminderPreferences } | null;
      if (saved?.token && saved.preferences) {
        tokenRef.current = saved.token;
        setPreferences(saved.preferences);
        setEnabled(true);
        // Refresh the token and account association after browser or account changes.
        if ("Notification" in window && Notification.permission === "granted" && !syncRef.current) {
          syncRef.current = messagingToken().then(async token => {
            await updateSubscription("save", token, saved.preferences, language);
            if (token !== saved.token) await updateSubscription("disable", saved.token, saved.preferences, language).catch(() => {});
            tokenRef.current = token;
            localStorage.setItem(storageKey, JSON.stringify({ token, preferences: saved.preferences }));
          }).catch(() => {}).finally(() => { syncRef.current = null; });
        }
      }
    } catch {}
    return () => {
      window.removeEventListener("beforeinstallprompt", beforeInstall);
      window.removeEventListener("appinstalled", installedHandler);
    };
  }, [language, languageReady]);

  async function install() {
    if (!prompt) {
      setMessage("On iPhone or iPad, open Safari’s Share menu and choose Add to Home Screen. On Android, use your browser menu and choose Install app or Add to Home screen.");
      return;
    }
    await prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
  }

  async function enable() {
    setMessage("");
    if (!firebaseConfigured || !process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY) {
      setMessage("Push reminders are not configured yet."); return;
    }
    if (!("Notification" in window)) {
      setMessage("Install the app on your Home Screen and open it there to enable reminders."); return;
    }
    // Permission must be requested directly from the user's tap.
    let permission: NotificationPermission;
    try { permission = await Notification.requestPermission(); }
    catch { setMessage("Notifications are unavailable in this browser. On iPhone, open the installed app from your Home Screen."); return; }
    if (permission !== "granted") {
      setMessage("Notifications are blocked or were declined. You can change permission in your device settings."); return;
    }
    setBusy(true);
    try {
      const token = await messagingToken();
      await updateSubscription("save", token, preferences, language);
      tokenRef.current = token;
      localStorage.setItem(storageKey, JSON.stringify({ token, preferences }));
      setEnabled(true); setMessage("Reminders are on.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not enable reminders."); }
    finally { setBusy(false); }
  }

  async function save() {
    setBusy(true); setMessage("");
    try {
      await syncRef.current;
      await updateSubscription("save", tokenRef.current, preferences, language);
      localStorage.setItem(storageKey, JSON.stringify({ token: tokenRef.current, preferences }));
      setMessage("Reminder preferences saved.");
    } catch { setMessage("Could not save reminder preferences. Please try again."); }
    finally { setBusy(false); }
  }

  async function disable() {
    setBusy(true); setMessage("");
    try {
      await syncRef.current;
      await updateSubscription("disable", tokenRef.current, preferences, language);
      localStorage.removeItem(storageKey);
      tokenRef.current = "";
      setEnabled(false); setMessage("Reminders are off.");
      const messaging = await import("firebase/messaging");
      await messaging.deleteToken(messaging.getMessaging(getFirebase().app)).catch(() => {});
    } catch { setMessage("Could not turn off reminders on the server. Please try again."); }
    finally { setBusy(false); }
  }

  return <div className="app-settings-page">
      <TopBar title="App & reminders" />
      <section className="app-settings-hero">
        <div className="app-settings-illustration" aria-hidden><span>✦</span><b>✧</b><i>◖</i></div>
        <div><p className="admin-eyebrow">Make it yours</p><h2>Keep your next round close.</h2><p>Install Church Friendlies and choose a gentle nudge when a new challenge is waiting.</p></div>
      </section>
      <div className="app-settings-grid">
        <section className="app-settings-card">
          <div className="app-settings-card-icon">⌂</div><div className="grid gap-2">
          <h3>{installed ? "App installed" : "Install on your phone"}</h3>
          <p>{installed ? "Church Friendlies is ready on your Home Screen." : "Add Church Friendlies to your Home Screen for quick, app-like access."}</p>
          {!installed && <button className="invite-action justify-self-start" onClick={() => void install()}>Add to Home Screen</button>}
          </div>
        </section>
        <section className="app-settings-card app-settings-reminders">
          <div className="app-settings-card-icon">♧</div><div className="grid gap-2">
          <h3>Play reminders</h3>
          <p>Choose what you receive. Times follow your device’s time zone.</p>
          {([
            ["daily", "Daily challenge · 9 am"],
            ["weekly", "Weekly challenges · Monday noon"],
            ["encouragement", "Solo Walk encouragement · Tue, Thu, Sat at 5 pm"],
          ] as const).map(([key, label]) => <label key={key} className="flex items-center gap-2">
            <input type="checkbox" checked={preferences[key]} disabled={busy}
              onChange={e => setPreferences(p => ({ ...p, [key]: e.target.checked }))} />{label}
          </label>)}
          {enabled ? <>
            <button className="invite-action" disabled={busy} onClick={() => void save()}>Save preferences</button>
            <button className="account-button" disabled={busy} onClick={() => void disable()}>Turn off reminders</button>
          </> : <button className="invite-action" disabled={busy || !Object.values(preferences).some(Boolean)}
            onClick={() => void enable()}>Enable push reminders</button>}
          <p className="text-sm">On iPhone or iPad, install the app first and open it from the Home Screen to receive push notifications.</p>
          </div>
        </section>
      </div>
      {message && <p role="status" className="app-settings-message">{message}</p>}
      <Link href="/" className="account-button justify-self-start">Back to game</Link>
    </div>;
}
