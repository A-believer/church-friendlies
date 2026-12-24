"use client";

import { useEffect, useState } from "react";
import { gameRequest } from "@/lib/game-client";
import { duelBadges, type DuelHistory as History } from "@/lib/duel-history";
import { firebaseConfigured } from "@/lib/firebase";
import { LEVEL_INFO, type Difficulty } from "@/lib/questions";
import SectionArt from "./SectionArt";
import { useLanguage } from "@/components/LanguageProvider";

export default function DuelHistory() {
  const { language } = useLanguage();
  const [history, setHistory] = useState<History | null>(null);
  const [error, setError] = useState(false);
  const load = () => {
    void gameRequest<History>({ action: "friendly-history" })
      .then(h => { setHistory(h); setError(false); }).catch(() => setError(true));
  };
  useEffect(() => { if (firebaseConfigured) load(); }, []);
  if (!firebaseConfigured) return null;
  return <section className="duel-history">
    <div className="duel-history-heading">
      <div><p className="feature-eyebrow">Friends</p><h2>Friendly duel history</h2></div>
      <SectionArt kind="standing" />
    </div>
    {error ? <p role="alert">Couldn’t load your duels. <button className="compact-button" onClick={load}>Retry</button></p>
      : !history ? <p role="status">Loading your duels…</p> : <>
        <p className="duel-history-summary">{history.played} played · {history.wins} wins · {history.perfects} perfect rounds</p>
        <div className="duel-badges">{duelBadges(history).map(b =>
          <span key={b.title} title={b.description} data-earned={b.earned}>{b.earned ? "✓" : "○"} {b.title}</span>)}</div>
        <details><summary>Achievement requirements</summary>
          <ul className="duel-history-list">{duelBadges(history).map(b =>
            <li key={b.title}><strong>{b.title}</strong><span>{b.description}</span></li>)}</ul>
        </details>
        {history.recent.length > 0 ? <details>
          <summary>Recent duels</summary>
          <ul className="duel-history-list">{history.recent.map(r => <li key={r.matchId}>
            <span><strong>{r.opponent}</strong><small>{LEVEL_INFO[r.level as Difficulty]?.name ?? r.level} · {new Date(r.date).toLocaleDateString(language)}</small></span>
            <span>{r.correct}–{r.opponentCorrect} · {r.outcome}</span>
          </li>)}</ul>
        </details> : <p className="duel-history-summary">Complete a friend challenge to start your history.</p>}
      </>}
  </section>;
}
