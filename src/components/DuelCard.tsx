"use client";

import { useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";

export default function DuelCard({ kind, title, detail, link }: {
  kind: "invite" | "result"; title: string; detail: string; link?: string;
}) {
  const { t } = useLanguage();
  const [status, setStatus] = useState("");
  async function download() {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080; canvas.height = 1080;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error();
      ctx.fillStyle = "#382956"; ctx.fillRect(0, 0, 1080, 1080);
      ctx.fillStyle = "#e4d7ff"; ctx.fillRect(32, 32, 1016, 1016);
      ctx.strokeStyle = "#b9a1e9"; ctx.lineWidth = 8; ctx.strokeRect(56, 56, 968, 968);
      ctx.fillStyle = "#362451"; ctx.font = "bold 40px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(t("CHURCH FRIENDLIES"), 540, 145);
      ctx.fillStyle = kind === "invite" ? "#ffe2c4" : "#ffedbd";
      ctx.beginPath(); ctx.arc(540, 350, 130, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#7045a0"; ctx.font = "bold 100px Georgia"; ctx.fillText(kind === "invite" ? "✦" : "★", 540, 385);
      ctx.fillStyle = "#362451"; ctx.font = "bold 70px Georgia"; ctx.fillText(t(title), 540, 615, 850);
      ctx.font = "36px sans-serif"; ctx.fillText(t(detail), 540, 710, 850);
      ctx.font = "bold 30px sans-serif"; ctx.fillText(t("Bible learning • Church Friendlies"), 540, 950, 850);
      const a = document.createElement("a");
      a.download = `church-friendlies-duel-${kind}.png`; a.href = canvas.toDataURL("image/png"); a.click();
      setStatus("Card downloaded.");
    } catch { setStatus("Couldn’t download the card. Please try again."); }
  }
  async function copyLink() {
    try { await navigator.clipboard.writeText(link ?? ""); setStatus("Challenge link copied."); }
    catch { setStatus("Copy the challenge link from the invite panel."); }
  }
  return <div className="duel-card-actions">
    <button type="button" className="compact-button" onClick={() => void download()}>Download {kind} card</button>
    {link && <button type="button" className="compact-button" onClick={() => void copyLink()}>Copy link</button>}
    <span role="status" className="duel-card-status">{status}</span>
  </div>;
}
