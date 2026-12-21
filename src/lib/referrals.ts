import { ensureSignedIn } from "./firebase";

export async function referralRequest(action: "get" | "claim", code?: string) {
  const user = await ensureSignedIn();
  const token = await user.getIdToken();
  const res = await fetch("/api/referral", {
    method: "POST", cache: "no-store", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ action, code }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Referral service unavailable.");
  return data as { gamerId?: string; referralState?: string; referrals?: number; referralEnabled?: boolean; referralXp?: number; suspended?: boolean };
}
