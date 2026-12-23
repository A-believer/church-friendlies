"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { StoryScene } from "./story-library";

const moods: Record<StoryScene, number[]> = {
  pasture: [60,64,67,71], desert: [57,60,64,69], prison: [54,57,61,66],
  palace: [60,64,67,72], river: [62,65,69,74], bush: [57,60,64,70],
  sea: [55,58,62,67], mountain: [59,62,66,71], valley: [57,60,64,67], city: [60,63,67,72],
};

export function useStoryAudio(scene: StoryScene | null) {
  const [enabled, setEnabled] = useState(false);
  const context = useRef<AudioContext | null>(null);
  const output = useRef<GainNode | null>(null);
  const enabledRef = useRef(false);

  const tone = useCallback((note: number, at: number, duration: number, volume: number, type: OscillatorType = "sine") => {
    const ctx = context.current;
    const out = output.current;
    if (!ctx || !out) return;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + Math.min(.07, duration / 3));
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    osc.connect(gain); gain.connect(out); osc.start(at); osc.stop(at + duration + .02);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }, []);

  const toggle = useCallback(async () => {
    if (enabledRef.current) {
      enabledRef.current = false; setEnabled(false);
      if (context.current && output.current) output.current.gain.setTargetAtTime(0, context.current.currentTime, .04);
      return;
    }
    try {
      if (!context.current) {
        context.current = new AudioContext();
        output.current = context.current.createGain();
        output.current.gain.value = 0;
        output.current.connect(context.current.destination);
      }
      await context.current.resume();
      output.current!.gain.setTargetAtTime(.45, context.current.currentTime, .05);
      enabledRef.current = true; setEnabled(true);
    } catch { enabledRef.current = false; setEnabled(false); }
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("story-audio", { detail: enabled }));
    return () => { window.dispatchEvent(new CustomEvent("story-audio", { detail: false })); };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !scene || !context.current) return;
    const ctx = context.current, notes = moods[scene];
    let step = 0;
    const play = () => {
      if (ctx.state !== "running" || !enabledRef.current) return;
      const at = ctx.currentTime + .03;
      const sequence = [0, 2, 1, 3, 2, 1, 0, 1];
      tone(notes[sequence[step % sequence.length]], at, .85, .075, "triangle");
      if (step % 4 === 0) tone(notes[0] - 12, at, 2.8, .07);
      step++;
    };
    play();
    const timer = window.setInterval(play, 650);
    return () => window.clearInterval(timer);
  }, [enabled, scene, tone]);

  useEffect(() => () => {
    enabledRef.current = false;
    void context.current?.close();
    context.current = null; output.current = null;
    window.dispatchEvent(new CustomEvent("story-audio", { detail: false }));
  }, []);

  const cue = useCallback((kind: "turn" | "correct" | "retry" | "complete") => {
    if (!enabledRef.current || !context.current) return;
    const notes = kind === "correct" ? [67,72] : kind === "complete" ? [60,64,67,72] : kind === "retry" ? [62,60] : [64,67];
    const at = context.current.currentTime + .02;
    notes.forEach((note, i) => tone(note, at + i * .11, .35, .12, "sine"));
  }, [tone]);
  return { enabled, toggle, cue };
}
