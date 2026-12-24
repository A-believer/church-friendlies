"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";

type Theme = "system" | "light" | "dark";
const key = "churchfriendlies.theme";

export default function Preferences() {
  const [theme, setTheme] = useState<Theme>("system");
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const { language, setLanguage, t } = useLanguage();
  const pathname = usePathname();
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
    <div ref={container} className="relative self-end">
      <button type="button" aria-label={t("Choose theme")} title={t("Choose theme")} aria-expanded={open} onClick={() => setOpen(!open)}
        className="compact-button icon-button">
        <ThemeIcon dark={dark} />
      </button>
      {open && <div className="theme-menu">
        {pathname !== "/admin" && !pathname.startsWith("/admin/") && <>
          <p className="px-3 pb-1 pt-2 text-xs font-extrabold uppercase tracking-wide text-slate-500">{t("Language")}</p>
          {(["en", "es", "fr"] as const).map(choice => <button key={choice} type="button" aria-pressed={language === choice}
            onClick={() => setLanguage(choice)} className="theme-option">
            {choice === "en" ? "English" : choice === "es" ? "Español" : "Français"}
            {language === choice && <span aria-hidden>✓</span>}
          </button>)}
          <p className="px-3 pb-1 pt-3 text-xs font-extrabold uppercase tracking-wide text-slate-500">{t("Theme")}</p>
        </>}
        {(["light", "dark", "system"] as const).map((choice) => (
          <button key={choice} type="button" aria-pressed={theme === choice} onClick={() => choose(choice)}
            className="theme-option">
            {choice === "system" ? <span aria-hidden>▣</span> : <ThemeIcon dark={choice === "dark"} />}
            {t(choice[0].toUpperCase() + choice.slice(1))} {theme === choice && <span aria-hidden>✓</span>}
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
