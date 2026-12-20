import {
  doc,
  setDoc,
  increment,
  serverTimestamp,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebase, ensureSignedIn } from "./firebase";
import type { Profile } from "./profile";
import { profileLocation } from "./profile";

export interface DenominationStats {
  key: string;
  name: string;
  abbr: string;
  totalPoints: number;
  gamesPlayed: number;
  wins: number;
  lastLocation?: string;
}

/** Adds a finished game's points to the player's denomination on the leaderboard. */
export async function recordGame(profile: Profile, points: number, won: boolean) {
  await ensureSignedIn();
  const { db } = getFirebase();
  await setDoc(
    doc(db, "denominations", profile.denomKey),
    {
      name: profile.denomName,
      abbr: profile.denomAbbr,
      totalPoints: increment(Math.max(0, Math.round(points))),
      gamesPlayed: increment(1),
      wins: increment(won ? 1 : 0),
      lastLocation: profileLocation(profile),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribeLeaderboard(
  cb: (rows: DenominationStats[]) => void,
  onError: (e: Error) => void,
  max = 50
): Unsubscribe {
  const { db } = getFirebase();
  const q = query(collection(db, "denominations"), orderBy("totalPoints", "desc"), limit(max));
  return onSnapshot(
    q,
    (snap) =>
      cb(
        snap.docs.map((d) => {
          const x = d.data();
          return {
            key: d.id,
            name: x.name,
            abbr: x.abbr,
            totalPoints: x.totalPoints ?? 0,
            gamesPlayed: x.gamesPlayed ?? 0,
            wins: x.wins ?? 0,
            lastLocation: x.lastLocation,
          };
        })
      ),
    onError
  );
}
