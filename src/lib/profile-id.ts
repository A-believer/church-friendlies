import { signInWithCustomToken } from "firebase/auth";
import { ensureSignedIn, getFirebase } from "./firebase";

type ProfileIdResult = { id: string; key: string | null; assigned?: boolean; simplified?: boolean };
const storageKey = (uid: string) => "churchfriendlies.recovery." + uid;

export function savedRecovery(uid: string) {
  try { return JSON.parse(localStorage.getItem(storageKey(uid)) ?? "null") as ProfileIdResult | null; }
  catch { return null; }
}
async function request(action: string, extra: object = {}, token?: string) {
  const res = await fetch("/api/profile-id", {
    method: "POST", cache: "no-store",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: JSON.stringify({ action, ...extra }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Profile service unavailable.");
  return data;
}
let initializing: Promise<ProfileIdResult> | undefined;
let initializingUid = "";
export async function initializeProfileId() {
  const user = await ensureSignedIn();
  if (initializing && initializingUid === user.uid) return initializing;
  initializingUid = user.uid;
  const work = (async () => {
    const result = await request("initialize", {}, await user.getIdToken()) as ProfileIdResult;
    const previous = savedRecovery(user.uid);
    const combined = { ...result, key: result.key ?? previous?.key ?? null };
    localStorage.setItem(storageKey(user.uid), JSON.stringify(combined));
    return combined;
  })();
  initializing = work;
  try { return await work; } finally { if (initializing === work) initializing = undefined; }
}
export async function rotateRecoveryKey() {
  const user = await ensureSignedIn();
  const result = await request("rotate", {}, await user.getIdToken()) as ProfileIdResult;
  localStorage.setItem(storageKey(user.uid), JSON.stringify(result));
  return result;
}
export async function acknowledgeSimplifiedId() {
  const user = await ensureSignedIn();
  await request("acknowledge", {}, await user.getIdToken());
}
export async function resumeWithProfileId(id: string, key: string) {
  const result = await request("resume", { id, key });
  const { user } = await signInWithCustomToken(getFirebase().auth, result.token);
  localStorage.setItem(storageKey(user.uid), JSON.stringify({ id, key }));
}
