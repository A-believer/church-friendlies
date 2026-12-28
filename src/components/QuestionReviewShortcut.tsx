"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { gameRequest } from "@/lib/game-client";
import type { ReviewRecord } from "@/lib/question-review-client";
import { ensureSignedIn } from "@/lib/firebase";
import { readLocalQuestionReviews, mergeQuestionReviews, writeMergedQuestionReviews } from "@/lib/question-review-client";

export default function QuestionReviewShortcut() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let active = true;
    void ensureSignedIn().then(async user => {
      const local = readLocalQuestionReviews(user.uid);
      if (active) setCount(local.length);
      try {
        const result = await gameRequest<{ items: ReviewRecord[] }>({ action: "question-review-state" });
        const merged = mergeQuestionReviews(result.items, local);
        writeMergedQuestionReviews(user.uid, merged);
        if (active) setCount(merged.length);
      } catch {}
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  if (!count) return null;
  return <Link href="/review" className="block rounded-2xl bg-amber-50 p-4 font-bold text-amber-950 ring-1 ring-amber-200">
    Review {count} missed question{count === 1 ? "" : "s"} <span aria-hidden>→</span>
  </Link>;
}
