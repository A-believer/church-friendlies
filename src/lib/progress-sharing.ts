export type ShareStats = { kind: "streak" | "progress"; streak?: number; best?: number; rounds?: number; xp?: number };

export function localShareProgress(uid: string): ShareStats | null {
  try {
    const saved = JSON.parse(localStorage.getItem(`churchfriendlies.shareProgress.${uid}`) ?? "null") as { rounds: number; xp: number } | null;
    return saved?.rounds ? { kind: "progress", rounds: saved.rounds, xp: saved.xp } : null;
  } catch { return null; }
}

export function recordShareMilestone(uid: string, activityId: string, xp: number) {
  try {
    const key = `churchfriendlies.shareProgress.${uid}`;
    const saved = JSON.parse(localStorage.getItem(key) ?? '{"rounds":0,"xp":0,"ids":[]}') as { rounds: number; xp: number; ids: string[] };
    if (saved.ids.includes(activityId)) return;
    saved.rounds++; saved.xp += Math.max(0, xp); saved.ids = [...saved.ids, activityId].slice(-100);
    localStorage.setItem(key, JSON.stringify(saved));
    if (saved.rounds % 3 === 0) {
      window.dispatchEvent(new CustomEvent<ShareStats>("share-progress-milestone", {
        detail: { kind: "progress", rounds: saved.rounds, xp: saved.xp },
      }));
    }
  } catch { /* Storage may be unavailable. */ }
}

export function shareCaption(stats: ShareStats) {
  return stats.kind === "streak" ? `I’m on a ${stats.streak}-day learning streak with Church Friendlies!`
    : `I’ve completed ${stats.rounds} rounds and earned ${stats.xp} XP on Church Friendlies!`;
}

export async function progressImage(stats: ShareStats): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080; canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image creation unavailable.");
  const gradient = ctx.createLinearGradient(0, 0, 1080, 1080);
  gradient.addColorStop(0, "#302042"); gradient.addColorStop(1, "#674492");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1080, 1080);
  ctx.strokeStyle = "#d9b77f"; ctx.lineWidth = 5; ctx.strokeRect(44, 44, 992, 992);
  ctx.fillStyle = "#f5d39a"; ctx.font = "bold 38px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("CHURCH FRIENDLIES", 540, 140);
  ctx.beginPath(); ctx.arc(540, 330, 105, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#523477"; ctx.font = "bold 110px Georgia"; ctx.fillText(stats.kind === "streak" ? "★" : "✦", 540, 370);
  ctx.fillStyle = "#fff5e4"; ctx.font = "bold 70px Georgia";
  ctx.fillText(stats.kind === "streak" ? "Learning streak" : "My learning progress", 540, 570, 880);
  ctx.font = "bold 82px sans-serif";
  ctx.fillText(stats.kind === "streak" ? `${stats.streak} days` : `${stats.rounds} rounds`, 540, 710, 880);
  ctx.fillStyle = "#f5d39a"; ctx.font = "38px sans-serif";
  ctx.fillText(stats.kind === "streak" ? `Best streak · ${stats.best ?? stats.streak} days` : `${stats.xp} XP earned`, 540, 800, 880);
  ctx.font = "bold 32px sans-serif"; ctx.fillText("Play the Word together", 540, 970);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Image unavailable.")), "image/png"));
}
