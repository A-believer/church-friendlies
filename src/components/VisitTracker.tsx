"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackSession } from "@/lib/visit-tracking";

export default function VisitTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname?.startsWith("/admin") || pathname === "/privacy") return;
    trackSession();
    let last = Date.now();
    const activity = () => {
      const now = Date.now();
      if (now - last < 60_000) return;
      last = now;
      trackSession();
    };
    window.addEventListener("pointerdown", activity);
    window.addEventListener("keydown", activity);
    return () => {
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("keydown", activity);
    };
  }, [pathname]);
  return null;
}
