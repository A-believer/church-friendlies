"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/analytics";

export default function AnalyticsTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname) return;
    const safe = pathname.startsWith("/challenge/") ? "/challenge" : pathname;
    const query = new URLSearchParams(window.location.search);
    const params: Record<string, string> = { page_path: safe, page_location: window.location.origin + safe };
    for (const key of ["utm_source", "utm_medium", "utm_campaign"]) {
      const value = query.get(key);
      if (value && /^[a-z0-9_-]{1,60}$/i.test(value)) params[key] = value;
    }
    void trackEvent("page_view", params);
  }, [pathname]);
  return null;
}
