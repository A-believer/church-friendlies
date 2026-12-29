"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { gameRequest } from "@/lib/game-client";
import type { Retention } from "@/lib/learning-retention";
import { weeklyPlan, weeklyValue } from "@/lib/weekly-quests";
import { firebaseConfigured } from "@/lib/firebase";
import { ShareMyProgress, ShareProgressButton } from "./ProgressShare";
import { utcWeek } from "@/lib/learning-retention";
import { useLanguage } from "@/components/LanguageProvider";

export default function LearningGoals() {
  const { language, t } = useLanguage();
  const [data, setData] = useState<Retention | null>(null);
  const [error, setError] = useState(false);
  function refresh() {
    if (!firebaseConfigured) return;
    void gameRequest<Retention>({ action: "learning-progress" })
      .then(value => { setData(value); setError(false); }).catch(() => setError(true));
  }
  useEffect(() => {
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  useEffect(() => {
    if (data && window.location.hash === "#weekly-challenges") {
      document.getElementById("weekly-challenges")?.scrollIntoView();
    }
  }, [data]);
  function share(label: string) {
    if (!data) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1080; canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#382956"; ctx.fillRect(0, 0, 1080, 1080);
    ctx.fillStyle = "#e4d7ff"; ctx.fillRect(32, 32, 1016, 1016);
    ctx.strokeStyle = "#b9a1e9"; ctx.lineWidth = 8; ctx.strokeRect(54, 54, 972, 972);
    ctx.fillStyle = "#362451"; ctx.font = "bold 40px sans-serif"; ctx.fillText(t("CHURCH FRIENDLIES"), 90, 140);
    ctx.fillStyle = "#ffe2c4"; ctx.beginPath(); ctx.arc(540, 355, 130, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7045a0"; ctx.font = "bold 90px Georgia"; ctx.textAlign = "center"; ctx.fillText("★", 540, 385);
    ctx.fillStyle = "#362451"; ctx.font = "bold 68px Georgia"; ctx.fillText(t(label), 540, 640, 860);
    ctx.font = "36px sans-serif"; ctx.fillText(t("Keep learning with us"), 540, 750);
    const a = document.createElement("a"); a.download = "church-friendlies-achievement.png";
    a.href = canvas.toDataURL("image/png"); a.click();
  }
  if (!firebaseConfigured) return null;
  if (error) return <p role="alert" className="learning-error">Learning goals couldn’t load. <button onClick={refresh}>Retry</button></p>;
  if (!data) return null;
  const plan = weeklyPlan(data.week);
  const completed = plan.quests.filter(q => weeklyValue(data.weeklyLog, q.metric) >= q.goal).length;
  const monday = data.week || utcWeek(new Date().toISOString().slice(0, 10));
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.parse(monday + "T00:00:00Z") + i * 86400000);
    return { id: date.toISOString().slice(0, 10), label: date.toLocaleDateString(language, { weekday: "short", timeZone: "UTC" }) };
  });
  return <section aria-label="Learning goals" className="learning-goals">
    <article className="learning-card learning-streak streak-card">
      <details className="streak-dropdown">
      <summary>
        <span className="streak-summary-copy"><span className="learning-eyebrow">Daily habit</span>
          <span className="streak-title">Learning streak</span>
          <span className="streak-summary-count">{t("{1} day{2}").replace("{1}", String(data.streak)).replace("{2}", data.streak === 1 ? "" : "s")}</span>
        </span>
        <RetentionArt kind="streak" />
      </summary>
      <div className="streak-details">
      <div className="streak-days" aria-label="This week’s learning days">
        {days.map(day => <div key={day.id} className="streak-day">
          <span data-complete={data.days.includes(day.id)} aria-label={day.label + (data.days.includes(day.id) ? " completed" : " not completed")}>
            {data.days.includes(day.id) ? "✓" : "·"}
          </span><small>{day.label}</small>
        </div>)}
      </div>
      <div className="learning-stats"><span>{t("Best {1} days").replace("{1}", String(data.best))}</span><span>{t("{1} protection").replace("{1}", String(data.shields))}</span></div>
      <p className="learning-description">{t("Complete a round with a correct answer each day. Reach 7 days to earn protection.")}</p>
      <div className="learning-badges">{[3, 7, 30].map(n =>
        <span key={n} data-earned={data.best >= n}>{data.best >= n ? "✓" : "○"} {t("{1} days").replace("{1}", String(n))}</span>)}</div>
      {data.streak > 0 && <ShareProgressButton stats={{ kind: "streak", streak: data.streak, best: data.best }} />}
      <ShareMyProgress />
      </div>
      </details>
    </article>
    <article id="weekly-challenges" className="learning-card learning-quests">
      <details className="learning-quest-dropdown">
      <summary>
        <span className="learning-card-heading">
          <span><span className="learning-eyebrow">This week</span><span className="learning-quest-title">Weekly challenges</span></span>
          <RetentionArt kind="quest" />
        </span>
        <span className="learning-dropdown-status"><span>{plan.name} · {t("{1}/10 completed").replace("{1}", String(completed))}</span></span>
      </summary>
      <p className="learning-description">Progress resets at the start of Monday. Score at least one correct answer for a round to count.</p>
      <div className="learning-quest-list">
      {plan.quests.map(q => {
        const value = weeklyValue(data.weeklyLog, q.metric);
        return <div key={q.metric} className="learning-quest">
          <div className="learning-quest-label"><span>{q.title}</span><strong>{Math.min(value, q.goal)}/{q.goal}</strong></div>
          <progress aria-label={q.title} max={q.goal} value={Math.min(value, q.goal)} />
          {value >= q.goal && <span className="learning-complete">✓ Completed</span>}
        </div>;
      })}
      </div>
      </details>
      <div className="learning-actions"><Link href="#game-modes" className="learning-action">Choose a game mode →</Link>
      {completed === 10 &&
        <button className="learning-action" onClick={() => share("Weekly quests complete")}>Download quest card</button>}</div>
    </article>
  </section>;
}

function RetentionArt({ kind }: { kind: "streak" | "quest" }) {
  return <svg className="learning-art" viewBox="0 0 100 90" aria-hidden="true">
    <circle cx="50" cy="45" r="36" fill="currentColor" opacity=".12" />
    {kind === "streak" ? <g stroke="#85503b" strokeWidth="2.5" strokeLinejoin="round">
      <path d="M50 9c5 21 27 27 27 49a27 27 0 0 1-54 0c0-13 9-24 19-33-1 14 5 18 8 20 7-10 6-23 0-36Z" fill="#f59c68" />
      <path d="M50 42c2 11 14 17 14 28a14 14 0 0 1-28 0c0-9 8-17 14-28Z" fill="#ffd478" />
    </g> : <g stroke="#59457f" strokeWidth="2.5" strokeLinejoin="round">
      <path d="M29 17h44v55H29q-9 0-9-9V25q0-8 9-8Z" fill="#a98be8" />
      <path d="M31 13h43v51H31q-8 0-8 8V23q0-10 8-10Z" fill="#e0d3ff" />
      <path d="M35 29h27M35 38h20M35 47h16" fill="none" strokeLinecap="round" />
      <path d="m65 52 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill="#ffd16b" />
    </g>}
  </svg>;
}
