"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { gameRequest } from "@/lib/game-client";
import type { ReviewRecord } from "@/lib/question-review-client";
import { ensureSignedIn } from "@/lib/firebase";
import { readLocalQuestionReviews, mergeQuestionReviews, writeMergedQuestionReviews } from "@/lib/question-review-client";

export default function QuestionReviewShortcut() {
  const [count, setCount] = useState(0);
  const refresh = useCallback(async () => {
    try {
      const user = await ensureSignedIn();
      const local = readLocalQuestionReviews(user.uid);
      setCount(local.length);
      try {
        const result = await gameRequest<{ items: ReviewRecord[] }>({ action: "question-review-state" });
        const merged = mergeQuestionReviews(result.items, readLocalQuestionReviews(user.uid));
        writeMergedQuestionReviews(user.uid, merged);
        setCount(merged.length);
      } catch {}
    } catch {}
  }, []);
  useEffect(() => {
    let active = true;
    const syncLocal = async () => {
      try { setCount(readLocalQuestionReviews((await ensureSignedIn()).uid).length); } catch {}
    };
    const onReviewChange = () => { void syncLocal(); };
    queueMicrotask(() => { if (active) void refresh(); });
    const timer = setInterval(() => { if (active) void refresh(); }, 60_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", onReviewChange);
    window.addEventListener("question-review-change", onReviewChange);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", onReviewChange);
      window.removeEventListener("question-review-change", onReviewChange);
    };
  }, [refresh]);
  if (!count) return null;
  return <Link href="/review" className="block rounded-2xl bg-amber-50 p-4 font-bold text-amber-950 ring-1 ring-amber-200">
    Review {count} missed question{count === 1 ? "" : "s"} <span aria-hidden>→</span>
  </Link>;
}
