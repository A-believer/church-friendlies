"use client";

import { useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { doc, getDocFromServer } from "firebase/firestore";
import { getFirebase, firebaseConfigured } from "@/lib/firebase";
import { MAX_PLAYER_LEVEL, xpProgress } from "@/lib/player-xp";

type Reward = { id: number; earned: number; from?: number; to?: number };

function RewardCard({ reward, close }: { reward: Reward; close: () => void }) {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(reward.from ?? reward.to ?? 0);
  const [complete, setComplete] = useState(false);
  useEffect(() => {
    if (reward.from === undefined || reward.to === undefined || reduced) return;
    const end = reward.to;
    let stop = () => {};
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    function segment(start: number) {
      if (!active) return;
      const p = xpProgress(start);
      const crossing = !p.maxed && p.next <= end;
      const target = crossing ? Math.max(start, p.next - 1) : end;
      const duration = Math.max(.25, 2 * (target - start) / Math.max(1, end - (reward.from ?? 0)));
      const animation = animate(start, target, {
        duration, ease: "easeOut", onUpdate: setValue,
        onComplete: () => {
          if (!active) return;
          if (crossing) {
            timer = setTimeout(() => {
              if (!active) return;
              setValue(p.next);
              if (p.next >= end) setComplete(true);
              else segment(p.next);
            }, 250);
          } else setComplete(true);
        },
      });
      stop = () => animation.stop();
    }
    segment(reward.from);
    return () => { active = false; stop(); if (timer) clearTimeout(timer); };
  }, [reward, reduced]);
  const done = complete || Boolean(reduced) || reward.from === undefined || reward.to === undefined;
  const progress = xpProgress(reduced ? reward.to ?? value : value);
  const leveled = reward.from !== undefined && progress.level > xpProgress(reward.from).level;
  return <motion.section className="xp-reward-card" aria-label="XP reward"
    initial={reduced ? false : { opacity: 0, y: 24, scale: .96 }}
    animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
    transition={{ duration: .3 }}>
    <div className="xp-reward-heading">
      <motion.span key={leveled ? progress.level : "start"} className="player-badge" aria-hidden
        initial={reduced || !leveled ? false : { scale: .75, rotate: -12 }}
        animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>✦</motion.span>
      <div><strong>{leveled ? "Level up!" : "XP earned"}</strong>
        <p>{done ? "+" + reward.earned.toLocaleString() : "+" + Math.round(value - (reward.from ?? 0)).toLocaleString()} XP</p></div>
      <button className="account-button" onClick={close} aria-label="Dismiss XP reward">×</button>
    </div>
    {reward.to !== undefined && <>
      <div className="xp-reward-label"><span>Level {progress.level}</span>
        <span>{progress.maxed ? "Maximum level" : progress.xp.toLocaleString() + " / " + progress.next.toLocaleString() + " XP"}</span></div>
      <div className="xp-track" role="progressbar" aria-label="Level progress" aria-valuemin={0}
        aria-valuemax={100} aria-valuenow={Math.round(progress.fraction * 100)}>
        <span style={{ width: progress.fraction * 100 + "%" }} />
      </div>
      {progress.level === MAX_PLAYER_LEVEL && done && <p className="xp-reward-label">Level 100 achieved</p>}
    </>}
  </motion.section>;
}

export default function XpCelebration() {
  const [reward, setReward] = useState<Reward | null>(null);
  const sequence = useRef(0);
  useEffect(() => {
    let active = true;
    const earned = async (event: Event) => {
      const amount = (event as CustomEvent<number>).detail;
      if (!Number.isFinite(amount) || amount <= 0) return;
      const id = ++sequence.current;
      let to: number | undefined;
      try {
        const auth = firebaseConfigured ? getFirebase().auth : null;
        if (auth?.currentUser) {
          const snap = await getDocFromServer(doc(getFirebase().db, "playerXp", auth.currentUser.uid));
          to = Number(snap.data()?.xp);
          if (!Number.isFinite(to) || to < amount) to = undefined;
        }
      } catch { /* Still show the confirmed reward if the progress read fails. */ }
      if (active && id === sequence.current) setReward({ id, earned: amount, to, from: to === undefined ? undefined : to - amount });
    };
    window.addEventListener("player-xp-earned", earned);
    return () => { active = false; window.removeEventListener("player-xp-earned", earned); };
  }, []);
  useEffect(() => {
    if (!reward) return;
    const timer = setTimeout(() => setReward(null), 6500);
    return () => clearTimeout(timer);
  }, [reward]);
  return <div className="xp-reward-region">
    <span className="sr-only" role="status">{reward ? reward.earned + " XP earned" +
      (reward.to !== undefined && reward.from !== undefined && xpProgress(reward.to).level > xpProgress(reward.from).level
        ? ". Level " + xpProgress(reward.to).level + " reached." : "") : ""}</span>
    <AnimatePresence>{reward && <RewardCard key={reward.id} reward={reward} close={() => setReward(null)} />}</AnimatePresence>
  </div>;
}
