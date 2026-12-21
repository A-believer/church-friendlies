"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { motion, MotionConfig } from "framer-motion";

export default function AppMotion({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new WeakSet<Element>();
    let disposed = false;
    let animations: { revert: () => void }[] = [];
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || seen.has(entry.target)) continue;
        seen.add(entry.target);
        observer.unobserve(entry.target);
        const target = entry.target;
        void import("gsap").then(({ gsap }) => {
          if (disposed || !target.isConnected) return;
          const context = gsap.context(() => {
            gsap.fromTo(target, { y: 10, opacity: 0.8 }, { y: 0, opacity: 1, duration: 0.35, ease: "power2.out", clearProps: "transform,opacity" });
          });
          animations.push(context);
        }).catch(() => {});
      }
    }, { threshold: 0.08 });
    const observe = () => element.querySelectorAll("[data-scroll-reveal]").forEach(node => {
      if (!seen.has(node)) observer.observe(node);
    });
    observe();
    const changes = new MutationObserver(records => {
      if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1))) observe();
    });
    changes.observe(element, { childList: true, subtree: true });
    return () => {
      disposed = true;
      observer.disconnect(); changes.disconnect();
      animations.forEach(animation => animation.revert());
      animations = [];
    };
  }, [path]);
  return <MotionConfig reducedMotion="user">
    <motion.div key={path} ref={root} initial={{ opacity: 0.96, y: 3 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16 }} className="flex flex-1 flex-col">
      {children}
    </motion.div>
  </MotionConfig>;
}
