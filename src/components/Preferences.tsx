"use client";

import { useEffect, useRef, useState } from "react";

type Theme = "system" | "light" | "dark";
const key = "churchfriendlies.theme";

export default function Preferences() {
  const [theme, setTheme] = useState<Theme>("system");
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const stored = localStorage.getItem(key);
      const choice = stored === "light" || stored === "dark" ? stored : "system";
      const isDark = choice === "dark" || (choice === "system" && media.matches);
      setTheme(choice);
      setDark(isDark);
      document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!container.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  function choose(next: Theme) {
    localStorage.setItem(key, next);
    const isDark = next === "dark" || (next === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    setTheme(next); setDark(isDark); setOpen(false);
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  }
  return (
    <div ref={container} className="relative mt-6 self-end">
      <button type="button" aria-label="Choose theme" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-700 ring-1 ring-slate-200">
        <ThemeIcon dark={dark} />
      </button>
      {open && <div className="absolute bottom-12 right-0 z-20 grid w-36 gap-1 rounded-2xl bg-white p-2 shadow-lg ring-1 ring-slate-200">
        {(["light", "dark", "system"] as const).map((choice) => (
          <button key={choice} type="button" aria-pressed={theme === choice} onClick={() => choose(choice)}
            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-slate-700 ${theme === choice ? "bg-indigo-50" : ""}`}>
            {choice === "system" ? <span aria-hidden>▣</span> : <ThemeIcon dark={choice === "dark"} />}
            {choice[0].toUpperCase() + choice.slice(1)} {theme === choice && <span aria-hidden>✓</span>}
          </button>
        ))}
      </div>}
    </div>
  );
}

function ThemeIcon({ dark }: { dark: boolean }) {
  return <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {dark ? <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" /> : <>
      <circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19" />
    </>}
  </svg>;
}
