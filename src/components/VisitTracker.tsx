"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function VisitTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname?.startsWith("/admin") || pathname === "/privacy") return;
    try {
      if (localStorage.getItem("churchfriendlies.noTracking") === "yes") return;
      let browserId = localStorage.getItem("churchfriendlies.visitor");
      if (!browserId) {
        browserId = crypto.randomUUID();
        localStorage.setItem("churchfriendlies.visitor", browserId);
      }
      const day = new Date().toISOString().slice(0, 10);
      const key = "churchfriendlies.visitDay";
      if (localStorage.getItem(key) === day) return;
      void fetch("/api/visit", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ browserId }),
      }).then((res) => { if (res.ok) localStorage.setItem(key, day); }).catch(() => {});
    } catch {
      // Browsers without local storage or secure random IDs can still use the app.
    }
  }, [pathname]);
  return null;
}
