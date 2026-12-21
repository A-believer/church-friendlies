import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  deleteDoc,
  updateDoc,
  where,
  Timestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebase, ensureSignedIn } from "./firebase";
import type { Profile } from "./profile";
import { profileLocation } from "./profile";
import { type Difficulty, type Question } from "./questions";
import { loadQuestionBank, selectQuestions } from "./question-bank";

export interface PlayerInfo {
  displayName?: string;
  denomKey: string;
  denomName: string;
  denomAbbr: string;
  location: string;
}

export interface MatchDoc {
  players: string[];
  info: Record<string, PlayerInfo>;
  questionIds: string[];
  questionSnapshots?: Question[];
  seed: string;
  level?: Difficulty;
  createdAt?: Timestamp;
}


export interface PlayerProgress {
  index: number; // number of questions answered
  score: number;
  correct: number;
  done: boolean;
}

const HEARTBEAT_MS = 8_000;
const STALE_MS = 25_000;
const RETRY_MS = 2_500;

/**
 * Joins the global matchmaking queue. Calls `onMatched` once paired.
 * Returns a cancel function.
 */
export async function joinQueue(
  profile: Profile,
  onMatched: (matchId: string, uid: string) => void,
  onError: (e: Error) => void,
  level: Difficulty = "medium"
): Promise<() => void> {
  const bank = await loadQuestionBank();
  const selected = selectQuestions(bank, level);
  const user = await ensureSignedIn();
  const uid = user.uid;
  const { db } = getFirebase();
  const queueCol = collection(db, "queue");
  const myRef = doc(queueCol, uid);

  let stopped = false;
  let matched = false;
  let serverOffset = 0; // serverTime - localTime, so heartbeats from other clocks compare fairly
  const timers: ReturnType<typeof setInterval>[] = [];
  let unsub: Unsubscribe | null = null;

  const info: PlayerInfo = {
    denomKey: profile.denomKey,
    denomName: profile.denomName,
    denomAbbr: profile.denomAbbr,
    location: profileLocation(profile),
  };

  await setDoc(myRef, {
    uid,
    ...info,
    level,
    sameDenomOnly: false,
    status: "waiting",
    matchId: null,
    heartbeat: serverTimestamp(),
    expireAt: Timestamp.fromMillis(Date.now() + 86_400_000),
  });

  const stop = () => {
    stopped = true;
    timers.forEach(clearInterval);
    unsub?.();
  };

  unsub = onSnapshot(
    myRef,
    (snap) => {
      const d = snap.data();
      if (!d) return;
      if (d.heartbeat instanceof Timestamp && !snap.metadata.hasPendingWrites) {
        serverOffset = d.heartbeat.toMillis() - Date.now();
      }
      if (d.status === "matched" && d.matchId && !matched) {
        matched = true;
        stop();
        deleteDoc(myRef).catch(() => {});
        onMatched(d.matchId, uid);
      }
    },
    (e) => onError(e)
  );

  let matching = false;
  const tryMatch = async () => {
    if (stopped || matched || matching) return;
    matching = true;
    try {
      const snap = await getDocs(query(queueCol, where("status", "==", "waiting"), limit(30)));
      const now = Date.now() + serverOffset;
      const candidates = snap.docs
        .map((d) => d.data())
        .filter((d) => d.uid !== uid)
        .filter((d) => d.heartbeat instanceof Timestamp && now - d.heartbeat.toMillis() < STALE_MS)
        .filter((d) => (d.level ?? "medium") === level)
        .filter((d) => d.denomKey !== profile.denomKey && !d.sameDenomOnly)
        .sort((a, b) => a.heartbeat.toMillis() - b.heartbeat.toMillis());

      for (const c of candidates) {
        if (stopped || matched) return;
        const theirRef = doc(queueCol, c.uid as string);
        const matchRef = doc(collection(db, "matches"));
        const ok = await runTransaction(db, async (tx) => {
          const [mine, theirs] = await Promise.all([tx.get(myRef), tx.get(theirRef)]);
          if (mine.data()?.status !== "waiting" || theirs.data()?.status !== "waiting") return false;
          const t = theirs.data()!;
          if ((t.level ?? "medium") !== level || t.denomKey === profile.denomKey || t.sameDenomOnly) return false;
          const match: Omit<MatchDoc, "createdAt"> & { createdAt: unknown; expireAt: Timestamp } = {
            players: [uid, t.uid],
            info: {
              [uid]: info,
              [t.uid]: {
                denomKey: t.denomKey,
                denomName: t.denomName,
                denomAbbr: t.denomAbbr,
                location: t.location,
              },
            },
            questionIds: selected.map(q => q.id),
            questionSnapshots: selected,
            level,
            seed: matchRef.id,
            createdAt: serverTimestamp(),
            expireAt: Timestamp.fromMillis(Date.now() + 86_400_000),
          };
          tx.set(matchRef, match);
          tx.update(theirRef, { status: "matched", matchId: matchRef.id });
          tx.update(myRef, { status: "matched", matchId: matchRef.id });
          return true;
        });
        if (ok) return; // our own snapshot listener will fire onMatched
      }
    } catch (e) {
      console.warn("matchmaking attempt failed", e);
    } finally {
      matching = false;
    }
  };

  timers.push(setInterval(tryMatch, RETRY_MS));
  timers.push(
    setInterval(() => {
      if (!stopped && !matched) updateDoc(myRef, { heartbeat: serverTimestamp() }).catch(() => {});
    }, HEARTBEAT_MS)
  );
  tryMatch();

  return () => {
    const wasMatched = matched;
    stop();
    if (!wasMatched) deleteDoc(myRef).catch(() => {});
  };
}

export function subscribeMatch(matchId: string, cb: (m: MatchDoc) => void, onError: (e: Error) => void) {
  const { db } = getFirebase();
  return onSnapshot(
    doc(db, "matches", matchId),
    (s) => {
      // Wait for the server timestamp before starting the shared countdown.
      if (s.exists() && s.data().createdAt instanceof Timestamp) cb(s.data() as MatchDoc);
    },
    onError
  );
}

export function subscribeProgress(
  matchId: string,
  uid: string,
  cb: (p: PlayerProgress | null) => void
) {
  const { db } = getFirebase();
  return onSnapshot(doc(db, "matches", matchId, "progress", uid), (s) =>
    cb(s.exists() ? (s.data() as PlayerProgress) : null)
  );
}

export async function writeProgress(matchId: string, uid: string, p: PlayerProgress) {
  const { db } = getFirebase();
  await setDoc(doc(db, "matches", matchId, "progress", uid), {
    ...p,
    updatedAt: serverTimestamp(),
  });
}
