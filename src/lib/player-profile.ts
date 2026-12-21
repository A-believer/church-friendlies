import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { ensureSignedIn, getFirebase } from "./firebase";
import type { Profile } from "./profile";

export async function savePlayerProfile(profile: Profile) {
  const user = await ensureSignedIn();
  const { db } = getFirebase();
  await setDoc(doc(db, "players", user.uid), {
    ...(profile.displayName ? { displayName: profile.displayName } : {}),
    denomKey: profile.denomKey,
    denomName: profile.denomName,
    denomAbbr: profile.denomAbbr,
    country: profile.country,
    updatedAt: serverTimestamp(),
  });
}
