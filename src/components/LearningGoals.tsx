"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { gameRequest } from "@/lib/game-client";
import { quests, type Retention } from "@/lib/learning-retention";
import { firebaseConfigured } from "@/lib/firebase";

export default function LearningGoals() {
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
  function share(label: string) {
    if (!data) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1080; canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#25205b"; ctx.fillRect(0, 0, 1080, 1080);
    ctx.fillStyle = "#ffcf68"; ctx.font = "bold 48px sans-serif"; ctx.fillText("CHURCH FRIENDLIES", 80, 130);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 90px sans-serif"; ctx.fillText(label, 80, 520, 920);
    ctx.font = "40px sans-serif"; ctx.fillText("Keep learning with us", 80, 640);
    const a = document.createElement("a"); a.download = "church-friendlies-achievement.png";
    a.href = canvas.toDataURL("image/png"); a.click();
  }
  if (!firebaseConfigured) return null;
  if (error) return <p role="alert">Learning goals couldn’t load. <button onClick={refresh}>Retry</button></p>;
  if (!data) return null;
  return <section aria-label="Learning goals" className="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-5 space-y-4">
    <div><h2 className="text-xl font-black">🔥 Learning streak</h2>
      <p>{data.streak} days · Best {data.best} · {data.shields} streak protection</p>
      <p className="text-sm">Complete a round with a correct answer each UTC day. Reach 7 days to earn one protection.</p>
      <div className="flex flex-wrap gap-2">{[3, 7, 30].map(n =>
        <span key={n} className="rounded-full border px-3 py-1 text-sm">{data.best >= n ? "🏅" : "🔒"} {n} days</span>)}</div>
      {data.streak > 0 && <button className="font-bold underline" onClick={() => share(data.streak + "-day learning streak")}>Download streak card</button>}
    </div>
    <div><h2 className="text-xl font-black">📜 Weekly quests</h2>
      <p className="text-sm">Resets Monday at 00:00 UTC.</p>
      {quests.map(q => {
        const value = q.key === "days" ? data.days.length : data[q.key];
        return <div key={q.key} className="my-2">
          <div className="flex justify-between gap-2"><span>{q.title}</span><strong>{Math.min(value, q.goal)}/{q.goal}</strong></div>
          <progress aria-label={q.title} max={q.goal} value={Math.min(value, q.goal)} className="w-full accent-amber-500" />
          {value >= q.goal && <span className="text-sm font-bold">✓ Completed</span>}
        </div>;
      })}
      <Link href="/daily" className="font-bold underline">Play today’s challenge</Link>
      {quests.every(q => (q.key === "days" ? data.days.length : data[q.key]) >= q.goal) &&
        <button className="ml-3 font-bold underline" onClick={() => share("Weekly quests complete")}>Download quest card</button>}
    </div>
  </section>;
}
