"use client";

import { useEffect, useRef, useState } from "react";
import { useTableInsight } from "@/components/AdminInsights";
import type { BoardEntry, StandingKey } from "@/lib/admin-firestore";
import type { GameReport } from "@/lib/game-stats";
import { seasonWeekNumber, WEEK_MS, weekId, weekStart } from "@/lib/weekly-season";

const boards: Record<StandingKey, string> = {
  all: "All time", solo: "Solo", battle: "Challenges", easy: "Beginner",
  medium: "Enthusiast", apologist: "Apologist", hard: "Theologian", expert: "Elder",
};
type Kind = "leaderboard" | "games" | "community";
type Row = { label: string; value: string; rank?: number };
type Graphic = { title: string; subtitle: string; rows: Row[]; note: string };
const number = (n: number) => n.toLocaleString("en-US");

async function load<T>(url: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { cache: "no-store", signal });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not load stats.");
  return data as T;
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function fitted(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, size: number, weight: number) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  while (ctx.measureText(text).width > width && size > 18) {
    size--;
    ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  }
  if (ctx.measureText(text).width > width) {
    while (text.length && ctx.measureText(text + "…").width > width) text = text.slice(0, -1);
    text += "…";
  }
  ctx.fillText(text, x, y);
}

function drawGraphic(canvas: HTMLCanvasElement, graphic: Graphic, logo?: HTMLImageElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#141425"; ctx.fillRect(0, 0, 1080, 1920);
  ctx.save();
  ctx.globalAlpha = .16; ctx.strokeStyle = "#a88ce6"; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath(); ctx.arc(1060, 120, 100 + i * 42, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  if (logo) ctx.drawImage(logo, 68, 84, 58, 58);
  ctx.fillStyle = "#ffffff"; fitted(ctx, "CHURCH FRIENDLIES", 146, 124, 800, 34, 800);
  ctx.fillStyle = "#ffd16b"; fitted(ctx, graphic.subtitle.toUpperCase(), 68, 220, 940, 29, 750);
  ctx.fillStyle = "#ffffff"; fitted(ctx, graphic.title, 68, 303, 944, 62, 850);
  const n = graphic.rows.length;
  const rowHeight = n > 5 ? 123 : n <= 4 ? 310 : 245;
  const start = 355;
  graphic.rows.forEach((row, i) => {
    const y = start + i * rowHeight;
    ctx.fillStyle = i === 0 ? "#382956" : "#22243b";
    rounded(ctx, 68, y, 944, rowHeight - 12, 23);
    ctx.fillStyle = ["#b9a1e9", "#64cbbb", "#ffac91", "#ffd16b"][i % 4];
    rounded(ctx, 68, y + 18, 7, rowHeight - 48, 3);
    if (row.rank !== undefined) {
      ctx.fillStyle = i === 0 ? "#ffd16b" : "#c1a9ff";
      fitted(ctx, `#${row.rank}`, 94, y + (rowHeight - 12) / 2 + 12, 110, 34, 800);
      ctx.fillStyle = "#ffffff";
      fitted(ctx, row.label, 216, y + (rowHeight - 12) / 2 + 12, 520, 35, 750);
      ctx.fillStyle = "#ffd16b"; ctx.textAlign = "right";
      fitted(ctx, row.value, 982, y + (rowHeight - 12) / 2 + 12, 228, 34, 800);
      ctx.textAlign = "left";
    } else {
      ctx.fillStyle = "#c1c9e3"; fitted(ctx, row.label, 102, y + rowHeight / 2 - 20, 860, 32, 650);
      ctx.fillStyle = "#ffffff"; fitted(ctx, row.value, 102, y + rowHeight / 2 + 55, 860, 58, 850);
    }
  });
  ctx.fillStyle = "#64cbbb"; ctx.fillRect(68, 1645, 944, 3);
  ctx.fillStyle = "#ffffff"; fitted(ctx, "Play. Learn. Represent your church.", 68, 1713, 940, 36, 750);
  ctx.fillStyle = "#c1c9e3"; fitted(ctx, graphic.note, 68, 1768, 940, 25, 550);
}

export default function SocialGraphics({ refresh }: { refresh: number }) {
  const insight = useTableInsight("activities", {}, refresh);
  const [kind, setKind] = useState<Kind>("leaderboard");
  const [board, setBoard] = useState<StandingKey>("all");
  const [rangeStart, setRangeStart] = useState(0);
  const [leaderboardCount, setLeaderboardCount] = useState(0);
  const [leaderboardWeek, setLeaderboardWeek] = useState("");
  const weeks = Array.from({ length: Math.max(1, Math.floor((weekStart() - Date.parse("2026-12-20T00:00:00Z")) / WEEK_MS) + 1) }, (_, i) =>
    weekId(weekStart() - i * WEEK_MS));
  const [country, setCountry] = useState("");
  const [auto, setAuto] = useState(true);
  const [pausedForQuota, setPausedForQuota] = useState(false);
  const [reload, setReload] = useState(0);
  const [graphic, setGraphic] = useState<Graphic | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let rateLimited = false;
    async function update() {
      try {
        const signal = controller.signal;
        let next: Graphic;
        if (kind === "leaderboard") {
          const params = new URLSearchParams({ board, country });
          const url = leaderboardWeek
            ? `/api/admin/leaderboard?week=${encodeURIComponent(leaderboardWeek)}`
            : `/api/admin/graphic-leaderboard?${params}`;
          const data = await load<{ entries: BoardEntry[] }>(url, signal);
          if (!signal.aborted) setLeaderboardCount(data.entries.length);
          const rows = data.entries.slice(rangeStart, rangeStart + 10).map(e => ({ label: e.name, value: number(e.points), rank: e.rank }));
          if (!rows.length) throw new Error("No standings for this selection.");
          next = { title: `Places ${rangeStart + 1}–${rangeStart + rows.length}`, subtitle: leaderboardWeek
            ? `Week ${seasonWeekNumber(leaderboardWeek) ?? 1}` : `${boards[board]} · ${country || "Worldwide"}`, rows,
            note: "Scores in points · Ties share a rank" };
        } else if (kind === "games") {
          const data = await load<GameReport>("/api/admin/game-stats", signal);
          const today = data.days.at(-1);
          const rows = [{ label: "Completed plays · all time", value: number(data.allTime) }];
          if (!data.partial) {
            rows.push({ label: "Completed plays · today", value: number((today?.solo ?? 0) + (today?.battle ?? 0)) });
            rows.push({ label: "Active players · last 7 days", value: number(data.activePlayers) });
            rows.push({ label: "Battle results · last 7 days", value: number(data.days.reduce((sum, d) => sum + d.battle, 0)) });
          }
          next = { title: "Game activity", subtitle: "Community stats", rows,
            note: "Completed player results · Battle results count per player" };
        } else {
          const data = await load<{ updatedAt: string; periods: { key: string; players: number; results: number }[] }>("/api/admin/insights?kind=periods", signal);
          const all = data.periods.find(p => p.key === "all")!;
          next = { title: "Thank you for playing", subtitle: "All-time participation",
            rows: [
              { label: "Unique players with completed games", value: number(all.players) },
              { label: "Completed player results", value: number(all.results) },
            ], note: "Players count distinct accounts; battle results count per player" };
        }
        if (!signal.aborted) { setGraphic(next); setError(""); setPausedForQuota(false); }
      } catch (err) {
        if (!controller.signal.aborted) {
          const message = err instanceof Error ? err.message : "Could not load stats.";
          rateLimited = /rate.limit|quota/i.test(message);
          setPausedForQuota(rateLimited); setGraphic(null); setError(message);
        }
      } finally {
        if (auto && !rateLimited && !controller.signal.aborted) timer = setTimeout(() => { if (!document.hidden) void update(); else schedule(); }, 60_000);
      }
    }
    function schedule() {
      if (!controller.signal.aborted) timer = setTimeout(() => { if (!document.hidden) void update(); else schedule(); }, 60_000);
    }
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      setGraphic(null); setError(""); setMessage("");
      void update();
    });
    return () => { controller.abort(); if (timer) clearTimeout(timer); };
  }, [kind, board, rangeStart, country, leaderboardWeek, auto, reload, refresh]);

  useEffect(() => {
    const target = canvas.current;
    if (!target || !graphic) return;
    const logo = new Image();
    logo.onload = () => drawGraphic(target, graphic, logo);
    logo.src = "/icon.svg";
    drawGraphic(target, graphic);
    return () => { logo.onload = null; };
  }, [graphic]);

  function makeBlob(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!canvas.current) { reject(new Error("Image unavailable.")); return; }
      canvas.current.toBlob(blob => blob ? resolve(blob) : reject(new Error("Image export failed.")), "image/png");
    });
  }
  async function exportImage(share: boolean) {
    try {
      const blob = await makeBlob();
      const file = new File([blob], `church-friendlies-${kind}.png`, { type: "image/png" });
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Church Friendlies stats" });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = file.name; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setMessage("PNG downloaded.");
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) setMessage("Could not export the image. Try downloading it.");
    }
  }

  return <section className="admin-panel grid gap-4">
    <div><p className="admin-eyebrow">Publishing</p><h3 className="text-xl font-black">Social graphics</h3>
      <p className="admin-note">Create a vertical 1080 × 1920 PNG from live dashboard data.</p></div>
    <div className="social-graphics-layout">
      <div className="grid content-start gap-3">
        <label className="admin-filter">Graphic type
          <select className="admin-input" value={kind} onChange={e => setKind(e.target.value as Kind)}>
            <option value="leaderboard">Denomination leaderboard</option><option value="games">Game activity</option><option value="community">Community reach</option>
          </select>
        </label>
        {kind === "leaderboard" && <>
          <label className="admin-filter">Week
            <select className="admin-input" value={leaderboardWeek} onChange={e => { setLeaderboardWeek(e.target.value); setRangeStart(0); }}>
              <option value="">All time</option>
              {weeks.map((week, i) => <option value={week} key={week}>Week {seasonWeekNumber(week) ?? weeks.length - i} · {i === 0 ? "In progress" : "Completed"}</option>)}
            </select>
          </label>
          {!leaderboardWeek && <>
            <label className="admin-filter">Leaderboard
              <select className="admin-input" value={board} onChange={e => { setBoard(e.target.value as StandingKey); setRangeStart(0); }}>
                {Object.entries(boards).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label className="admin-filter">Location
              <select className="admin-input" value={country} onChange={e => { setCountry(e.target.value); setRangeStart(0); }}>
                <option value="">Worldwide</option>
                {insight.data?.countries.map(c => <option key={c}>{c}</option>)}
              </select>
            </label>
          </>}
          <label className="admin-filter">Leaderboard positions
            <select className="admin-input" value={rangeStart} onChange={e => setRangeStart(Number(e.target.value))}>
              {Array.from({ length: Math.ceil(leaderboardCount / 10) }, (_, i) => i * 10).map(start =>
                <option value={start} key={start}>{start + 1}–{Math.min(start + 10, leaderboardCount)}</option>)}
            </select>
          </label>
        </>}
        <label className="admin-note flex items-center gap-2"><input type="checkbox" checked={auto && !pausedForQuota} onChange={e => { setAuto(e.target.checked); setReload(n => n + 1); }} /> Refresh every 60 seconds</label>
        <button className="admin-button" onClick={() => setReload(n => n + 1)}>Refresh preview</button>
        <button className="admin-primary" disabled={!graphic} onClick={() => void exportImage(false)}>Download PNG</button>
        <button className="admin-button" disabled={!graphic} onClick={() => void exportImage(true)}>Share image</button>
        <p className="admin-note">Share opens the device share menu where supported. Otherwise the PNG downloads.</p>
        {message && <p role="status" className="admin-note">{message}</p>}
      </div>
      <div className="social-preview">
        {error && <p role="alert" className="admin-error">{error}</p>}
        {!graphic && !error && <p className="admin-loading" role="status">Loading preview…</p>}
        <canvas ref={canvas} width={1080} height={1920} hidden={!graphic}
          aria-label={graphic ? `${graphic.title}. ${graphic.rows.map(r => `${r.label}: ${r.value}`).join(". ")}` : "Graphic preview"} role="img" />
      </div>
    </div>
  </section>;
}
