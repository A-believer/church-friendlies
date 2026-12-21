// Browser-only analytics helpers. A session ends after 30 minutes of inactivity or at UTC midnight.
const visitorKey = "churchfriendlies.visitor";
const sessionKey = "churchfriendlies.visitSession";

export function trackedBrowserId(): string | null {
  try {
    if (localStorage.getItem("churchfriendlies.noTracking") === "yes") return null;
    let id = localStorage.getItem(visitorKey);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(visitorKey, id);
    }
    return id;
  } catch { return null; }
}

export function trackSession() {
  try {
    const browserId = trackedBrowserId();
    if (!browserId) return;
    const now = Date.now();
    const day = new Date(now).toISOString().slice(0, 10);
    const saved = JSON.parse(sessionStorage.getItem(sessionKey) ?? "null") as { id: string; last: number; day: string; sent: boolean } | null;
    const session = saved && saved.day === day && now - saved.last < 30 * 60_000
      ? { ...saved, last: now } : { id: crypto.randomUUID(), last: now, day, sent: false };
    sessionStorage.setItem(sessionKey, JSON.stringify(session));
    if (session.sent) return;
    void fetch("/api/visit", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ browserId, sessionId: session.id }), keepalive: true,
    }).then(res => {
      if (!res.ok) return;
      const current = JSON.parse(sessionStorage.getItem(sessionKey) ?? "null") as typeof session | null;
      if (current?.id === session.id) sessionStorage.setItem(sessionKey, JSON.stringify({ ...current, sent: true }));
    }).catch(() => {});
  } catch { /* Storage and analytics are optional. */ }
}

export function linkCompletedGame(activityId: string, token: string) {
  const browserId = trackedBrowserId();
  if (!browserId) return;
  void fetch("/api/visit/played", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ browserId, activityId }), keepalive: true,
  }).catch(() => {});
}
