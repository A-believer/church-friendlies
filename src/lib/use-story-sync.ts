"use client";
import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { ensureSignedIn, firebaseConfigured } from "./firebase";
import { useProfile } from "./profile";
import { mergeStoryProgress } from "./story-merge";
import { STORY_STORAGE, type StoryProgress } from "./story-progress";

export function useStorySync(progress: StoryProgress | null, setProgress: Dispatch<SetStateAction<StoryProgress | null>>) {
  const { profile, loaded } = useProfile();
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("Connecting");
  const [profileId, setProfileId] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!loaded || !progress) return;
    if (!firebaseConfigured) { setStatus("Device only"); return; }
    let cancelled = false;
    void (async () => {
      try {
        const user = await ensureSignedIn();
        const token = await user.getIdToken();
        const res = await fetch("/api/story-progress", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        if (!res.ok) throw Error();
        const data = await res.json() as { progress: StoryProgress; profileId: string };
        if (cancelled) return;
        const merged = mergeStoryProgress(data.progress, progress);
        try { localStorage.setItem(STORY_STORAGE, JSON.stringify(merged)); } catch {}
        setProgress(merged);
        window.dispatchEvent(new Event("scripture-progress-change"));
        setProfileId(data.profileId); setReady(true); setStatus("Connected");
      } catch { if (!cancelled) setStatus("Offline · saved on device"); }
    })();
    return () => { cancelled = true; };
    // Connect once after local hydration, or when explicitly retried.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, Boolean(progress), attempt, setProgress]);
  useEffect(() => {
    if (!ready || !progress) return;
    let cancelled = false;
    const timer = setTimeout(() => { void (async () => {
      try {
        const user = await ensureSignedIn();
        const res = await fetch("/api/story-progress", { method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
          body: JSON.stringify({ progress, displayName: profile?.displayName || user.displayName || "" }) });
        if (!res.ok) throw Error();
        const data = await res.json() as { progress: StoryProgress; profileId: string };
        if (cancelled) return;
        setProfileId(data.profileId); setStatus("Saved online");
        setProgress(old => {
          if (!old) return old;
          const merged = mergeStoryProgress(data.progress, old);
          if (JSON.stringify(merged) === JSON.stringify(old)) return old;
          try { localStorage.setItem(STORY_STORAGE, JSON.stringify(merged)); } catch {}
          return merged;
        });
      } catch { if (!cancelled) setStatus("Sync failed · saved on device"); }
    })(); }, 500);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [progress, ready, profile?.displayName, setProgress]);
  return { status, profileId, name: profile?.displayName, retry: () => { setReady(false); retry(n => n + 1); } };
}
