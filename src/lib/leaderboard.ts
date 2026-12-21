import {
  doc,
  runTransaction,
  deleteField,
  increment,
  serverTimestamp,
  collection,

} from "firebase/firestore";
import { getFirebase, ensureSignedIn } from "./firebase";
import { LEVEL_INFO, type Difficulty } from "./questions";
import type { Profile } from "./profile";
import { linkCompletedGame } from "./visit-tracking";

/** Adds a finished game's points to the player's denomination on the leaderboard. */
export async function recordGame(profile: Profile, points: number, won: boolean, mode: "solo" | "battle", level: Difficulty = "medium") {
  const user = await ensureSignedIn();
  const { db } = getFirebase();
  const score = Math.max(0, Math.min(5 * LEVEL_INFO[level].weight, Math.round(points)));
  const activityRef = doc(collection(db, "activities"));
  const denomRef = doc(db, "denominations", profile.denomKey);
  await runTransaction(db, async (tx) => {
    const existing = (await tx.get(denomRef)).data();
    const name = existing?.name ?? profile.denomName;
    const abbr = existing?.abbr ?? profile.denomAbbr;
    tx.set(denomRef, {
      name,
      abbr,
      totalPoints: increment(score),
      rankingPoints: increment(score),
      gamesPlayed: increment(1),
      wins: increment(won ? 1 : 0),
      lastActivityId: activityRef.id,
      lastLocation: deleteField(),
      updatedAt: serverTimestamp(),
    }, { merge: true });
    tx.set(activityRef, {
      uid: user.uid,
      denomKey: profile.denomKey,
      denomName: name,
      denomAbbr: abbr,
      country: profile.country,
      mode,
      points: score,
      scoringVersion: 5,
      level,
      won,
      voided: false,
      createdAt: serverTimestamp(),
    });
    tx.set(doc(db, "players", user.uid), {
      ...(profile.displayName ? { displayName: profile.displayName } : {}),
      denomKey: profile.denomKey, denomName: name, denomAbbr: abbr,
      country: profile.country, updatedAt: serverTimestamp(),
    });
    return (existing?.rankingPoints ?? 0) + score as number;
  });
  // Analytics must never interrupt a completed game or its leaderboard update.
  void user.getIdToken().then(token => linkCompletedGame(activityRef.id, token)).catch(() => {});
  try { return (await denominationRank())?.rank ?? null; } catch { return null; }
}

/** Returns only the signed-in player's denomination standings. */
export async function denominationRank(): Promise<{ rank: number; points: number } | null> {
  const user = await ensureSignedIn();
  const token = await user.getIdToken();
  const res = await fetch("/api/denomination-rank", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) throw new Error("Rank unavailable.");
  return res.json();
}

