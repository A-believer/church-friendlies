"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage, type Language } from "@/components/LanguageProvider";
import { bibleLibrary } from "@/lib/bible-library";
import { bibleBookName } from "@/lib/bible/book-names";
import StoryDialog from "./StoryDialog";

type Verse = { number: string; text: string };
type BookCorpus = Record<string, Verse[][]>;
type TestamentKey = "old" | "new";
type CorpusLoader = () => Promise<BookCorpus>;

const corpora: Record<Language, Record<TestamentKey, CorpusLoader>> = {
  en: {
    old: async () => (await import("@/lib/bible/en/old-testament.json")).default as BookCorpus,
    new: async () => (await import("@/lib/bible/en/new-testament.json")).default as BookCorpus,
  },
  es: {
    old: async () => (await import("@/lib/bible/es/old-testament.json")).default as BookCorpus,
    new: async () => (await import("@/lib/bible/es/new-testament.json")).default as BookCorpus,
  },
  fr: {
    old: async () => (await import("@/lib/bible/fr/old-testament.json")).default as BookCorpus,
    new: async () => (await import("@/lib/bible/fr/new-testament.json")).default as BookCorpus,
  },
};

export default function BiblePassage({ book, start, end, close }: { book: string; start: number; end: number; close: () => void }) {
  const [chapter, setChapter] = useState(start);
  const [loaded, setLoaded] = useState<{ key: string; chapters?: Verse[][]; failed?: boolean } | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const { language, t } = useLanguage();
  const textRef = useRef<HTMLDivElement>(null);
  const oldTestament = bibleLibrary[0].sections.some(section => section.books.includes(book));
  const localizedBook = bibleBookName(book, language);
  const translationName = t(language === "es" ? "Reina-Valera 1909" : language === "fr" ? "Louis Segond 1910" : "King James Version (1769)");
  const loadKey = `${language}:${oldTestament ? "old" : "new"}:${book}`;

  useEffect(() => {
    let active = true;
    void corpora[language][oldTestament ? "old" : "new"]()
      .then(corpus => { if (active) setLoaded({ key: loadKey, chapters: corpus[book] ?? [] }); })
      .catch(() => { if (active) setLoaded({ key: loadKey, failed: true }); });
    return () => { active = false; };
  }, [book, language, loadKey, oldTestament, retryToken]);

  const isCurrent = loaded?.key === loadKey;
  const verses = isCurrent ? loaded.chapters?.[chapter - 1] ?? [] : [];
  return <StoryDialog title={t("Bible passage")} close={close}>
    <div className="trail-passage-tools"><div className="trail-chapter-field"><label htmlFor="passage-chapter">{t("Chapter")}</label>
      <div className="trail-select-wrap"><select id="passage-chapter" value={chapter} onChange={event => {
        setChapter(Number(event.target.value)); textRef.current?.scrollTo({ top: 0 });
      }}>
        {Array.from({ length: end - start + 1 }, (_, index) => <option key={index} value={start + index}>{localizedBook} {start + index}</option>)}
      </select><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></div></div>
      <small className="trail-translation">{translationName}</small></div>
    <div className="trail-passage-text" ref={textRef} tabIndex={0} aria-label={`${localizedBook} ${t("chapter")} ${chapter}`}>
      {!isCurrent ? <p role="status">{t("Loading Bible text…")}</p> : loaded?.failed ? <div role="alert"><p>{t("Bible text could not be loaded. Try again.")}</p><button className="story-quiet" onClick={() => setRetryToken(value => value + 1)}>{t("Try again")}</button></div> : verses.length ? verses.map(verse =>
        <p key={verse.number}><sup>{verse.number}</sup> {verse.text}</p>
      ) : <p>{t("No passage text is available for this chapter.")}</p>}
    </div>
  </StoryDialog>;
}
