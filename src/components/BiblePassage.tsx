"use client";
import { useRef, useState } from "react";
import kjv from "@/lib/kjv-law.json";
import StoryDialog from "./StoryDialog";
const names = ["Genesis","Exodus","Leviticus","Numbers","Deuteronomy"];
export default function BiblePassage({ book, start, end, close }: { book: string; start: number; end: number; close: () => void }) {
  const [chapter, setChapter] = useState(start);
  const textRef = useRef<HTMLDivElement>(null);
  const chapters = kjv[names.indexOf(book)] ?? [];
  return <StoryDialog title="Bible passage" close={close}>
    <div className="trail-passage-tools"><div className="trail-chapter-field"><label htmlFor="passage-chapter">Chapter</label>
      <div className="trail-select-wrap"><select id="passage-chapter" value={chapter} onChange={e => {
        setChapter(Number(e.target.value)); textRef.current?.scrollTo({ top: 0 });
      }}>
        {Array.from({length:end-start+1},(_,i) => <option key={i} value={start+i}>{book} {start+i}</option>)}
      </select><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></div></div>
      <small className="trail-translation">King James Version</small></div>
    <div className="trail-passage-text" ref={textRef} tabIndex={0} aria-label={`${book} chapter ${chapter}`}>{(chapters[chapter-1] ?? []).map((verse,i) => <p key={i}><sup>{i+1}</sup> {verse}</p>)}</div>
  </StoryDialog>;
}

