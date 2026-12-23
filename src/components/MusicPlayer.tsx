"use client";
import { useEffect, useRef, useState } from "react";
import ControlIcon from "./ControlIcon";

// Original instrumental compositions. Notes are MIDI pitches, 0 denotes a rest.
// The generated audio uses only Web Audio oscillators.
const hymns = {
  quiet: { bpm: 72, melody: [64,67,69,67,64,62,60,0,62,64,67,64,62,60,59,0], chords: [[48,55,60],[53,57,60],[55,59,62],[48,55,60]] },
  quiz: { bpm: 108, melody: [67,69,72,71,69,67,64,67,69,67,64,62,64,62,60,0], chords: [[48,55,60],[53,57,60],[55,59,62],[48,55,60]] },
};
export default function MusicPlayer() {
  const [enabled, setEnabled] = useState(false);
  const [quiz, setQuiz] = useState(false);
  const context = useRef<AudioContext | null>(null);
  const master = useRef<GainNode | null>(null);
  const storyAudio = useRef(false);
  const musicEnabled = useRef(false);
  useEffect(() => {
    const change = (event: Event) => {
      storyAudio.current = Boolean((event as CustomEvent<boolean>).detail);
      if (context.current && master.current) {
        master.current.gain.setTargetAtTime(musicEnabled.current && !storyAudio.current ? 0.3 : 0, context.current.currentTime, 0.04);
      }
    };
    window.addEventListener("story-audio", change);
    return () => window.removeEventListener("story-audio", change);
  }, []);
  useEffect(() => {
    const change = (e: Event) => setQuiz(Boolean((e as CustomEvent).detail));
    window.addEventListener("quiz-music", change);
    return () => window.removeEventListener("quiz-music", change);
  }, []);
  useEffect(() => {
    if (!enabled) return;
    const ctx = context.current;
    const out = master.current;
    if (!ctx || !out) return;
    const song = quiz ? hymns.quiz : hymns.quiet;
    let step = 0;
    let next = ctx.currentTime + 0.08;
    const beat = 60 / song.bpm;
    const tone = (note: number, at: number, duration: number, volume: number, type: OscillatorType) => {
      if (!note) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = 440 * Math.pow(2, (note - 69) / 12);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      osc.connect(gain); gain.connect(out);
      osc.start(at); osc.stop(at + duration + 0.02);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    };
    const schedule = () => {
      if (next < ctx.currentTime) next = ctx.currentTime + 0.03;
      while (next < ctx.currentTime + 0.15) {
        const i = step % song.melody.length;
        tone(song.melody[i], next, beat * 0.85, 0.12, "sine");
        if (i % 4 === 0) song.chords[Math.floor(i / 4)].forEach(n => tone(n, next, beat * 3.7, 0.035, "triangle"));
        next += beat; step++;
      }
    };
    schedule();
    const timer = setInterval(schedule, 60);
    return () => clearInterval(timer);
  }, [enabled, quiz]);
  useEffect(() => () => { void context.current?.close(); context.current = null; }, []);
  async function toggle() {
    if (enabled) {
      musicEnabled.current = false;
      master.current?.gain.setTargetAtTime(0, context.current!.currentTime, 0.03);
      setEnabled(false);
      return;
    }
    try {
      if (!context.current) {
        context.current = new AudioContext();
        master.current = context.current.createGain();
        master.current.gain.value = 0;
        master.current.connect(context.current.destination);
      }
      await context.current.resume();
      musicEnabled.current = true;
      master.current!.gain.setTargetAtTime(storyAudio.current ? 0 : 0.3, context.current.currentTime, 0.04);
      setEnabled(true);
    } catch { setEnabled(false); }
  }
  return <button type="button" className="compact-button icon-button music-control" aria-label={enabled ? "Turn music off" : "Turn music on"}
    title={enabled ? "Turn music off" : "Turn music on"} aria-pressed={enabled} onClick={() => void toggle()}>
    <ControlIcon name="music" />
  </button>;
}
