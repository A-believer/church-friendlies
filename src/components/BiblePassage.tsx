"use client";
import { useRef, useState } from "react";
import kjv from "@/lib/kjv-law.json";
import rv1909 from "@/lib/bible/rv1909-law.json";
import lsg1910 from "@/lib/bible/lsg1910-law.json";
import { bibleBookName } from "@/lib/bible/book-names";
import { useLanguage } from "@/components/LanguageProvider";
import StoryDialog from "./StoryDialog";
export default function BiblePassage({ book, start, end, close }: { book: string; start: number; end: number; close: () => void }) {
  const [chapter, setChapter] = useState(start);
  const { language } = useLanguage();
  const textRef = useRef<HTMLDivElement>(null);
  const names = ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy"];
  const bookIndex = names.indexOf(book);
  const localizedBook = bibleBookName(book, language);
  const chapters = language === "es" ? rv1909[bookIndex] ?? [] : language === "fr" ? lsg1910[bookIndex] ?? [] : kjv[bookIndex] ?? [];
  const translationName = language === "es" ? "Reina-Valera 1909" : language === "fr" ? "Louis Segond 1910" : "King James Version";
  return <StoryDialog title="Bible passage" close={close}>
    <div className="trail-passage-tools"><div className="trail-chapter-field"><label htmlFor="passage-chapter">Chapter</label>
      <div className="trail-select-wrap"><select id="passage-chapter" value={chapter} onChange={e => {
        setChapter(Number(e.target.value)); textRef.current?.scrollTo({ top: 0 });
      }}>
        {Array.from({length:end-start+1},(_,i) => <option key={i} value={start+i}>{localizedBook} {start+i}</option>)}
      </select><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></div></div>
      <small className="trail-translation">{translationName}</small></div>
    <div className="trail-passage-text" ref={textRef} tabIndex={0} aria-label={`${localizedBook} chapter ${chapter}`}>{(chapters[chapter-1] ?? []).map((verse,i) => {
      const label = typeof verse === "string" ? String(i + 1) : verse.number;
      const text = typeof verse === "string" ? verse : verse.text;
      return <p key={i}><sup>{label}</sup> {text}</p>;
    })}</div>
  </StoryDialog>;
}

