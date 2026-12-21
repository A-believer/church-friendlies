"use client";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { ensureSignedIn, firebaseConfigured, getFirebase } from "./firebase";
import { xpProgress } from "./player-xp";

export function usePlayerLevel() {
  const [level, setLevel] = useState(1);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!firebaseConfigured) return;
    let stop: (() => void) | undefined;
    const unsubscribe = onAuthStateChanged(getFirebase().auth, user => {
      stop?.();
      if (user) stop = onSnapshot(doc(getFirebase().db, "playerXp", user.uid), snap => {
        setLevel(xpProgress(Number(snap.data()?.xp ?? 0)).level); setReady(true);
      }, () => setReady(false));
    });
    void ensureSignedIn().catch(() => {});
    return () => { stop?.(); unsubscribe(); };
  }, []);
  return { level, ready };
}
