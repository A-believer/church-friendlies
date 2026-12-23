"use client";
import { motion } from "framer-motion";
import type { ReactNode, Ref } from "react";
import { LEVEL_INFO, type Difficulty } from "@/lib/questions";
import SectionArt from "./SectionArt";

export function QuizQuestionCard({ level, children, headingRef }: { level: Difficulty; children: ReactNode; headingRef?: Ref<HTMLHeadingElement> }) {
  return <div className="quiz-question rounded-3xl p-6 shadow-sm md:p-8">
    <div className="section-title"><SectionArt kind="quiz"/>
      <span className="text-xs font-bold">{LEVEL_INFO[level].name} · {LEVEL_INFO[level].weight} pts</span></div>
    <h2 ref={headingRef} tabIndex={-1} className="mt-5 text-xl font-extrabold leading-relaxed focus:outline-none md:text-2xl">{children}</h2>
  </div>;
}

export function QuizOption({ state, index, disabled, onClick, children, extra }: {
  state: "correct" | "wrong" | "default"; index: number; disabled: boolean;
  onClick: () => void; children: ReactNode; extra?: ReactNode;
}) {
  const color = state === "correct" ? "bg-emerald-500 ring-emerald-500 text-white" :
    state === "wrong" ? "bg-rose-500 ring-rose-500 text-white" : "bg-white ring-slate-200 text-slate-800";
  return <motion.button whileTap={{scale:0.985}} disabled={disabled} onClick={onClick}
    className={`flex min-h-14 items-center gap-3 rounded-2xl px-4 py-3 text-left text-base font-semibold ring-2 ${color}`}>
    <span className="font-black">{state === "correct" ? "✓" : state === "wrong" ? "✗" : "ABCD"[index]}</span>
    <span className="flex-1">{children}</span>{extra}
  </motion.button>;
}
