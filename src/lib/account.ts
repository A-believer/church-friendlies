import { GoogleAuthProvider, linkWithPopup, signInWithPopup, signInWithCredential, type OAuthCredential } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { ensureSignedIn, getFirebase } from "./firebase";
import { savePlayerProfile } from "./player-profile";
import type { Profile } from "./profile";

export const PROFILE_KEY = "churchfriendlies.profile.v3";
export async function googleAccount() {
  const user = await ensureSignedIn();
  const provider = new GoogleAuthProvider();
  if (user.providerData.some(p => p.providerId === "google.com")) return signInWithPopup(getFirebase().auth, provider);
  return linkWithPopup(user, provider);
}
export function googleConflict(error: unknown): OAuthCredential | null {
  const e = error as { code?: string };
  if (e?.code !== "auth/credential-already-in-use" && e?.code !== "auth/email-already-in-use") return null;
  return GoogleAuthProvider.credentialFromError(error as Parameters<typeof GoogleAuthProvider.credentialFromError>[0]);
}
export async function switchGoogle(credential: OAuthCredential) {
  return signInWithCredential(getFirebase().auth, credential);
}
export async function restoreAccount(switched: boolean) {
  const user = getFirebase().auth.currentUser;
  if (!user) throw new Error("Sign in required.");
  const snap = await getDoc(doc(getFirebase().db, "players", user.uid));
  if (switched) {
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem("faithfriendlies.profile.v2");
    localStorage.removeItem("faithclash.profile.v1");
    localStorage.removeItem("faithclash-level-progress-v1");
  }
  const data = snap.data();
  if (data?.denomKey && data.denomName && data.denomAbbr && data.country) {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ denomKey: data.denomKey, denomName: data.denomName,
      denomAbbr: data.denomAbbr, country: data.country, displayName: data.displayName || user.displayName || "" }));
  }
  if (!switched && !data?.displayName && user.displayName) {
    try {
      const local = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "null");
      if (local) localStorage.setItem(PROFILE_KEY, JSON.stringify({ ...local, displayName: user.displayName.slice(0, 40) }));
    } catch {}
  }
  if (!switched) {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const profile = JSON.parse(raw) as Profile;
      await savePlayerProfile(profile);
    }
  }
  if (user.displayName) localStorage.setItem("churchfriendlies.accountName", user.displayName.slice(0, 40));
  window.location.reload();
}
