import { collection, doc, runTransaction, serverTimestamp, setDoc, type Timestamp } from "firebase/firestore";
import { ensureSignedIn, getFirebase } from "./firebase";
import type { Profile } from "./profile";
import type { Difficulty } from "./questions";
import { loadQuestionBank, selectQuestions } from "./question-bank";
import type { PlayerInfo } from "./matchmaking";

export type NamedPlayer = PlayerInfo & { displayName: string };
export type Challenge = {
  hostUid: string;
  host: NamedPlayer;
  level: Difficulty;
  status: "waiting" | "active" | "cancelled";
  guestUid?: string;
  createdAt: Timestamp;
};

export const validChallengeId = (id: string) => /^[A-Za-z0-9]{20}$/.test(id);

function playerInfo(profile: Profile): NamedPlayer {
  const displayName = profile.displayName?.trim().slice(0, 40);
  if (!displayName) throw new Error("Add a player name first.");
  return { displayName, denomKey: profile.denomKey, denomName: profile.denomName,
    denomAbbr: profile.denomAbbr, location: profile.country };
}

export async function createChallenge(profile: Profile, level: Difficulty) {
  const host = playerInfo(profile);
  const user = await ensureSignedIn();
  const { db } = getFirebase();
  const ref = doc(collection(db, "challenges"));
  await setDoc(ref, { hostUid: user.uid, host, level, status: "waiting", createdAt: serverTimestamp() });
  return ref.id;
}

export async function acceptChallenge(id: string, profile: Profile) {
  if (!validChallengeId(id)) throw new Error("Invalid challenge link.");
  const bank = await loadQuestionBank();
  const guest = playerInfo(profile);
  const user = await ensureSignedIn();
  const { db } = getFirebase();
  await runTransaction(db, async tx => {
    const ref = doc(db, "challenges", id);
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error("Challenge not found.");
    const c = snap.data() as Challenge;
    if (c.status !== "waiting") throw new Error("This challenge is no longer available.");
    if (c.hostUid === user.uid) throw new Error("Share this link with a friend to start.");
    if (c.host.denomKey === guest.denomKey) throw new Error("Challenges are for players from different churches.");
    const selected = selectQuestions(bank, c.level);
    const matchRef = doc(db, "matches", id);
    tx.set(matchRef, {
      players: [c.hostUid, user.uid], info: { [c.hostUid]: c.host, [user.uid]: guest },
      questionIds: selected.map(q => q.id), questionSnapshots: selected, level: c.level, seed: id, createdAt: serverTimestamp(),
    });
    tx.update(ref, { status: "active", guestUid: user.uid });
  });
}

export async function cancelChallenge(id: string) {
  const { db } = getFirebase();
  await runTransaction(db, async tx => {
    const ref = doc(db, "challenges", id);
    const snap = await tx.get(ref);
    if (snap.exists() && snap.data().status === "waiting") tx.update(ref, { status: "cancelled" });
  });
}
