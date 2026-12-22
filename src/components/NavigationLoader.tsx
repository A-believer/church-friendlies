"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import BibleLoader from "@/components/BibleLoader";

function NavigationObserver() {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [phase, setPhase] = useState<"welcome" | "transition" | "pending" | null>("welcome");

  useEffect(() => {
    const hideAfter = (duration: number) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setPhase(null), duration);
    };
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      setPhase("transition");
      hideAfter(550);
    } else {
      hideAfter(1050);
    }
    return () => clearTimeout(timer.current);
  }, [pathname]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      setPhase("pending");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setPhase(null), 8000);
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  if (!phase) return null;
  return <div className={`navigation-loader navigation-loader-${phase}`}><BibleLoader welcome={phase === "welcome"} /></div>;
}

export default function NavigationLoader() {
  return <Suspense fallback={null}><NavigationObserver /></Suspense>;
}
