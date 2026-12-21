import type { Profile } from "./profile";
import { ensureSignedIn } from "./firebase";
import { gameRequest } from "./game-client";
import { linkCompletedGame } from "./visit-tracking";

export async function finishGame(profile: Profile, roundId: string) {
  const { activityId } = await gameRequest<{ activityId: string }>({ action: "finish", roundId, profile });
  const user = await ensureSignedIn();
  void user.getIdToken().then(token => linkCompletedGame(activityId, token)).catch(() => {});
  try { return (await denominationRank())?.rank ?? null; } catch { return null; }
}
export async function denominationRank(): Promise<{ rank: number; points: number } | null> {
  const user = await ensureSignedIn();
  const token = await user.getIdToken();
  const res = await fetch("/api/denomination-rank", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) throw new Error("Rank unavailable.");
  return res.json();
}
