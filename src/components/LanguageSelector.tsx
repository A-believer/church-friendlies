"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";

export default function LanguageSelector() {
  const pathname = usePathname();
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const admin = pathname === "/admin" || pathname.startsWith("/admin/");

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  if (admin) return null;
  return (
    <div ref={container} className="relative self-end">
      <button type="button" aria-label={t("Language")} title={t("Language")} aria-expanded={open}
        onClick={() => setOpen(value => !value)} className="compact-button icon-button">
        <GlobeIcon />
      </button>
      {open && <div className="theme-menu">
        <p className="px-3 pb-1 pt-2 text-xs font-extrabold uppercase tracking-wide text-slate-500">{t("Language")}</p>
        {(["en", "es", "fr"] as const).map(choice => <button key={choice} type="button"
          aria-pressed={language === choice} onClick={() => { setLanguage(choice); setOpen(false); }} className="theme-option">
          {choice === "en" ? "English" : choice === "es" ? "Español" : "Français"}
          {language === choice && <span aria-hidden>✓</span>}
        </button>)}
      </div>}
    </div>
  );
}

function GlobeIcon() {
  return <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </svg>;
}
