/* The worker displays data-only FCM messages in foreground and background. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("push", event => {
  let message;
  try { message = event.data?.json(); } catch { return; }
  const data = message?.data;
  if (!data?.title || !data?.body) return;
  const allowed = ["/daily", "/solo", "/#weekly-challenges"];
  const url = allowed.includes(data.url) ? data.url : "/";
  event.waitUntil(self.registration.showNotification(data.title, {
    body: data.body, icon: "/brand/app-192.png", badge: "/brand/app-192.png",
    data: { url },
  }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const app = windows.find(client => new URL(client.url).origin === self.location.origin);
    if (app) {
      const destination = await app.navigate(url.href);
      if (destination) return destination.focus();
    }
    return self.clients.openWindow(url.href);
  })());
});
