import { doc, getDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { ensureSignedIn, getFirebase, firebaseConfigured } from "./firebase";
import type { Difficulty } from "./questions";

export type Progress = Partial<Record<Difficulty, { rounds: number; perfect: number }>>;
const KEY = "faithclash-level-progress-v1";
let initialization: Promise<void> | undefined;
let queue: Promise<void> = Promise.resolve();
let pending = 0;

export function readProgress(): Progress {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}
function cache(data: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
  window.dispatchEvent(new Event("level-progress"));
}
export function initializeProgress() {
  if (!firebaseConfigured) return Promise.resolve();
  if (!initialization) {
    const local = readProgress();
    initialization = (async () => {
      const user = await ensureSignedIn();
      const ref = doc(getFirebase().db, "playerProgress", user.uid);
      const snap = await getDoc(ref);
      let levels: Progress;
      if (snap.exists()) levels = snap.data().levels as Progress;
      else levels = await runTransaction(getFirebase().db, async tx => {
        const current = await tx.get(ref);
        if (current.exists()) return current.data().levels as Progress;
        tx.set(ref, { levels: local, updatedAt: serverTimestamp() });
        return local;
      });
      if (!pending) cache(levels);
    })().catch(e => { initialization = undefined; throw e; });
  }
  return initialization;
}
export function saveLevelResult(level: Difficulty, correct: number): Progress {
  const data = readProgress();
  const old = data[level] ?? { rounds: 0, perfect: 0 };
  data[level] = { rounds: old.rounds + 1, perfect: old.perfect + (correct === 5 ? 1 : 0) };
  // Start initialization before updating the local cache so migration excludes this round.
  const ready = initializeProgress();
  pending++;
  cache(data);
  if (firebaseConfigured) {
    queue = queue.then(async () => {
      await ready;
      const user = await ensureSignedIn();
      const db = getFirebase().db;
      const ref = doc(db, "playerProgress", user.uid);
      const updated = await runTransaction(db, async tx => {
        const snap = await tx.get(ref);
        const levels: Progress = snap.exists() ? snap.data().levels : {};
        const prev = levels[level] ?? { rounds: 0, perfect: 0 };
        const next = { ...levels, [level]: { rounds: prev.rounds + 1, perfect: prev.perfect + (correct === 5 ? 1 : 0) } };
        tx.set(ref, { levels: next, updatedAt: serverTimestamp() });
        return next;
      });
      pending--;
      if (!pending) cache(updated);
      window.dispatchEvent(new Event("progress-saved"));
    }).catch(e => {
      pending = Math.max(0, pending - 1);
      console.error("Progress could not be saved", e);
      window.dispatchEvent(new Event("progress-save-error"));
    });
  } else pending--;
  return data;
}
