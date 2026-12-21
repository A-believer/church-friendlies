import { firebaseConfigured, getFirebase } from "./firebase";

type AnalyticsClient = import("firebase/analytics").Analytics;
let client: Promise<AnalyticsClient | null> | undefined;
async function analyticsClient() {
  if (!firebaseConfigured || !/^G-[A-Z0-9]+$/i.test(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID ?? "")
    || typeof window === "undefined" || localStorage.getItem("churchfriendlies.noTracking") === "yes") return null;
  if (!client) client = (async () => {
    try {
      const sdk = await import("firebase/analytics");
      if (!(await sdk.isSupported())) return null;
      const safePath = window.location.pathname.startsWith("/challenge/") ? "/challenge" : window.location.pathname;
      return sdk.initializeAnalytics(getFirebase().app, { config: {
        send_page_view: false, page_location: window.location.origin + safePath,
      } });
    } catch { return null; }
  })();
  return client;
}
export async function trackEvent(name: string, parameters: Record<string, string | number> = {}) {
  try {
    const analytics = await analyticsClient();
    if (!analytics || localStorage.getItem("churchfriendlies.noTracking") === "yes") return;
    const { logEvent } = await import("firebase/analytics");
    logEvent(analytics, name, parameters);
  } catch { /* Analytics must never interrupt play. */ }
}
