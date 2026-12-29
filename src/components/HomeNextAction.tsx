"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ensureSignedIn, firebaseConfigured } from "@/lib/firebase";
import { gameRequest } from "@/lib/game-client";
import { readLocalQuestionReviews, mergeQuestionReviews, type ReviewRecord } from "@/lib/question-review-client";
import { readStoryProgress, STORY_STORAGE } from "@/lib/story-progress";
import { stories } from "@/lib/story-library";
import { librarySlug } from "@/lib/story-navigation";
import { readProgress } from "@/lib/level-progress";
import { DIFFICULTY_UNLOCK } from "@/lib/game-unlocks";
import { LEVELS, LEVEL_INFO } from "@/lib/questions";
import { usePlayerLevel } from "@/lib/use-player-level";
import { weeklyPlan, weeklyValue } from "@/lib/weekly-quests";
import type { Retention } from "@/lib/learning-retention";
import { useLanguage } from "@/components/LanguageProvider";

type Recommendation = { title: string; reason: string; href: string; label: string };

export default function HomeNextAction() {
  const { t } = useLanguage();
  const [story, setStory] = useState<ReturnType<typeof readStoryProgress> | null>(null);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [retention, setRetention] = useState<Retention | null>(null);
  const [now, setNow] = useState(0);
  const [ready, setReady] = useState(false);
  const { level } = usePlayerLevel();

  const refresh = useCallback(async () => {
    setNow(Date.now());
    try { setStory(readStoryProgress(localStorage.getItem(STORY_STORAGE))); }
    catch { setStory(readStoryProgress(null)); }
    let local: ReviewRecord[] = [];
    try {
      const user = await ensureSignedIn();
      local = readLocalQuestionReviews(user.uid);
      if (firebaseConfigured) {
        const [remote, goals] = await Promise.all([
          gameRequest<{ items: ReviewRecord[] }>({ action: "question-review-state" }),
          gameRequest<Retention>({ action: "learning-progress" }),
        ]);
        local = mergeQuestionReviews(remote.items, local);
        setRetention(goals);
      }
    } catch {}
    setReviews(local);
    setReady(true);
  }, []);

  useEffect(() => {
    queueMicrotask(() => void refresh());
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("scripture-progress-change", refresh);
    window.addEventListener("question-review-change", refresh);
    window.addEventListener("level-progress", refresh);
    window.addEventListener("player-xp-earned", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("scripture-progress-change", refresh);
      window.removeEventListener("question-review-change", refresh);
      window.removeEventListener("level-progress", refresh);
      window.removeEventListener("player-xp-earned", refresh);
    };
  }, [refresh]);

  if (!ready) return null;
  const activeStory = story?.active ? stories.find(item => item.id === story.active) : undefined;
  const storyToContinue = (activeStory && (story?.completed[activeStory.id]?.length ?? 0) < activeStory.chapters.length
    ? activeStory : stories.find(item => (story?.completed[item.id]?.length ?? 0) > 0 && (story?.completed[item.id]?.length ?? 0) < item.chapters.length));
  let recommendation: Recommendation | null = null;
  if (storyToContinue && story) {
    const chapterIndex = story.completed[storyToContinue.id]?.length ?? 0;
    const chapter = storyToContinue.chapters[chapterIndex];
    recommendation = { title: t("Continue {1}").replace("{1}", t(storyToContinue.title)), reason: chapter
      ? t("Pick up with “{1}.”").replace("{1}", t(chapter.title)) : t("Continue the story you started."),
      href: chapter ? `/story/book/${librarySlug(storyToContinue.title)}/${chapter.id}` : `/story/book/${librarySlug(storyToContinue.title)}`, label: t("Continue story") };
  } else {
    const dueCount = reviews.filter(item => item.dueAt <= now).length;
    if (dueCount) recommendation = { title: t("Review {1} missed question{2}").replace("{1}", String(dueCount)).replace("{2}", dueCount === 1 ? "" : "s"),
      reason: t("A short retry helps the answer stick."), href: "/review", label: t("Start review") };
  }

  if (!recommendation) {
    const progress = readProgress();
    const highestPlayed = Math.max(-1, ...LEVELS.map((difficulty, index) => (progress[difficulty]?.rounds ?? 0) > 0 ? index : -1));
    const next = LEVELS.slice(Math.max(1, highestPlayed + 1)).find(difficulty => DIFFICULTY_UNLOCK[difficulty] <= level);
    if (next) {
      const mastered = highestPlayed >= 0 && (progress[LEVELS[highestPlayed]]?.perfect ?? 0) >= 3;
      recommendation = { title: t("Try {1}").replace("{1}", t(LEVEL_INFO[next].name)),
        reason: mastered ? t("You’ve mastered {1}. Take on the next level.").replace("{1}", t(LEVEL_INFO[LEVELS[highestPlayed]].name))
          : t("You’re ready to take on the next difficulty."),
        href: `/solo?level=${next}`, label: t("Try next level") };
    }
  }
  let weeklyNote = "";
  if (retention) {
    const plan = weeklyPlan(retention.week);
    const dailyQuest = plan.quests.find(q => q.metric === "dailyDays");
    if (dailyQuest) {
      const value = weeklyValue(retention.weeklyLog, dailyQuest.metric);
      if (value < dailyQuest.goal) weeklyNote = t("Weekly goal: {1}/{2} daily challenge days · {3}-day streak")
        .replace("{1}", String(value)).replace("{2}", String(dailyQuest.goal)).replace("{3}", String(retention.streak));
    }
  }
  recommendation ??= { title: t("Take today’s challenge"), reason: t("Five questions make a good next step for your week."), href: "/daily", label: t("Play daily challenge") };

  return <section aria-label={t("Your next step")} className="rounded-3xl bg-gradient-to-br from-indigo-700 to-violet-800 p-5 text-white shadow-md">
    <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-200">{t("Your next step")}</p>
    <h2 className="mt-1 text-2xl font-black">{recommendation.title}</h2>
    <p className="mt-1 text-sm text-indigo-100">{recommendation.reason}</p>
    {weeklyNote && <p className="mt-2 text-xs font-semibold text-indigo-200">{weeklyNote}</p>}
    <Link className="mt-4 inline-flex rounded-xl bg-white px-4 py-2 font-extrabold text-indigo-800" href={recommendation.href}>{recommendation.label} →</Link>
  </section>;
}
