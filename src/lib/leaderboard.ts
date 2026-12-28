import { ensureSignedIn } from "./firebase";
import { gameRequest } from "./game-client";
import { linkCompletedGame } from "./visit-tracking";
import { trackEvent } from "./analytics";
import { recordShareMilestone } from "./progress-sharing";

export async function finishGame(roundId: string, profile?: import("./profile").Profile) {
  const { activityId, xp, awarded } = await gameRequest<{ activityId: string; xp: number; awarded: boolean }>({ action: "finish", roundId, ...(profile ? { profile } : {}) });
  try {
    const key = "churchfriendlies.analytics.game." + activityId;
    if (awarded && !sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "yes");
      if (xp > 0) window.dispatchEvent(new CustomEvent("player-xp-earned", { detail: xp }));
      void trackEvent("game_completed");
    }
  } catch {}
  const user = await ensureSignedIn();
  if (awarded) recordShareMilestone(user.uid, activityId, xp);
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
