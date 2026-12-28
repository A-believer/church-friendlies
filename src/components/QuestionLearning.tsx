"use client";

import { useState } from "react";
import type { Question } from "@/lib/questions";
import { bibleLibrary } from "@/lib/bible-library";
import { useLanguage } from "@/components/LanguageProvider";
import BiblePassage from "./BiblePassage";

function passageStart(reference: string) {
  const text = reference.split(/[;,]/, 1)[0].trim().replace(/^Psalm(?=\s)/i, "Psalms");
  const books = bibleLibrary.flatMap(testament => testament.sections.flatMap(section => section.books))
    .sort((a, b) => b.length - a.length);
  for (const book of books) {
    if (!text.toLocaleLowerCase().startsWith(book.toLocaleLowerCase())) continue;
    const match = /^\s+(\d+)/.exec(text.slice(book.length));
    if (match) {
      const singleChapterBooks = new Set(["Obadiah", "Philemon", "2 John", "3 John", "Jude"]);
      return { book, chapter: singleChapterBooks.has(book) && !text.slice(book.length).includes(":") ? 1 : Number(match[1]) };
    }
  }
  return null;
}

export function questionExplanation(question: Question, translate: (value: string) => string = value => value) {
  return question.explanation?.trim()
    || translate("No explanation has been written for this question yet. Read the cited passage in context to check how it supports “{0}.”")
      .replace("{0}", question.options[0]);
}

export default function QuestionLearning({ question, compact = false, onPassageOpenChange }: {
  question: Question; compact?: boolean; onPassageOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();
  const passage = passageStart(question.reference);
  return <>
    <details className={`why-answer ${compact ? "why-answer-compact" : ""}`}>
      <summary><span>{t("Why this answer?")}</span><span className="why-answer-toggle" aria-hidden>⌄</span></summary>
      <div className="why-answer-content">
      <p>{questionExplanation(question, t)}</p>
      {passage ? <button type="button" className="w-fit font-bold underline" onClick={() => { setOpen(true); onPassageOpenChange?.(true); }}>
        {t("Read {0} in the Bible viewer").replace("{0}", question.reference)}
      </button> : <a className="w-fit font-bold text-indigo-800 underline" href={`https://www.biblegateway.com/passage/?search=${encodeURIComponent(question.reference)}&version=NKJV`} target="_blank" rel="noreferrer">
        {t("Read {0} · NKJV").replace("{0}", question.reference)}
      </a>}
      </div>
    </details>
    {open && passage && <BiblePassage book={passage.book} start={passage.chapter} end={passage.chapter} close={() => { setOpen(false); onPassageOpenChange?.(false); }} />}
  </>;
}
