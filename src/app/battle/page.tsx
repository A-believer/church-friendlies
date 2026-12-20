"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import QuizRunner, { type AnswerResult } from "@/components/QuizRunner";
import AnswerReview, { SaveStatus } from "@/components/AnswerReview";
import TopBar from "@/components/TopBar";
import { useProfile } from "@/lib/profile";
import { firebaseConfigured } from "@/lib/firebase";
import {
  joinQueue,
  subscribeMatch,
  subscribeProgress,
  writeProgress,
  type MatchDoc,
  type PlayerProgress,
} from "@/lib/matchmaking";
import { recordGame } from "@/lib/leaderboard";
import { QUESTIONS_PER_GAME } from "@/lib/questions";

type Phase = "setup" | "searching" | "vs" | "playing" | "waiting" | "done";

const PER_QUESTION_MAX_MS = 28_000;

export default function BattlePage() {
  const { profile, loaded } = useProfile();
  const [phase, setPhase] = useState<Phase>("setup");
  const [sameDenomOnly, setSameDenomOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchSecs, setSearchSecs] = useState(0);
  const [uid, setUid] = useState("");
  const [matchId, setMatchId] = useState("");
  const [match, setMatch] = useState<MatchDoc | null>(null);
  const [opp, setOpp] = useState<PlayerProgress | null>(null);
  const [oppGone, setOppGone] = useState(false);
  const [vsCount, setVsCount] = useState(4);
  const [myResults, setMyResults] = useState<AnswerResult[]>([]);
  const [myScore, setMyScore] = useState(0);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error" | "offline">("idle");
  const [rank, setRank] = useState<number | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);
  const recorded = useRef(false);

  const oppUid = match?.players.find((p) => p !== uid) ?? "";
  const oppInfo = match && oppUid ? match.info[oppUid] : null;

  // ── matchmaking ──
  const startSearch = async () => {
    if (!profile) return;
    setError(null);
    setSearchSecs(0);
    setPhase("searching");
    try {
      cancelRef.current = await joinQueue(
        profile,
        sameDenomOnly,
        (id, myUid) => {
          setUid(myUid);
          setMatchId(id);
        },
        (e) => {
          console.error(e);
          setError("Connection problem. Please try again.");
          setPhase("setup");
        }
      );
    } catch (e) {
      console.error(e);
      setError("Couldn’t join matchmaking. Check your connection and Firebase setup.");
      setPhase("setup");
    }
  };

  const cancelSearch = () => {
    cancelRef.current?.();
    cancelRef.current = null;
    setPhase("setup");
  };

  useEffect(() => () => cancelRef.current?.(), []);

  useEffect(() => {
    if (phase !== "searching") return;
    const t = setInterval(() => setSearchSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // ── match subscriptions ──
  useEffect(() => {
    if (!matchId) return;
    return subscribeMatch(matchId, setMatch, (e) => setError(e.message));
  }, [matchId]);

  useEffect(() => {
    if (!matchId || !oppUid) return;
    return subscribeProgress(matchId, oppUid, setOpp);
  }, [matchId, oppUid]);

  // once match doc loads: show VS screen, announce presence, countdown
  useEffect(() => {
    if (!match || !uid || phase !== "searching") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVsCount(4);
    setPhase("vs");
    writeProgress(matchId, uid, { index: 0, score: 0, correct: 0, done: false }).catch(() => {});
  }, [match, uid, phase, matchId]);

  useEffect(() => {
    if (phase !== "vs") return;
    const t = setInterval(() => {
      setVsCount((c) => {
        if (c <= 1) {
          clearInterval(t);
          setPhase("playing");
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  // opponent inactivity timeout (only while we wait for them)
  useEffect(() => {
    if (phase !== "waiting" || opp?.done) return;
    const remaining = (QUESTIONS_PER_GAME - (opp?.index ?? 0)) * PER_QUESTION_MAX_MS + 20_000;
    const t = setTimeout(() => setOppGone(true), remaining);
    return () => clearTimeout(t);
  }, [phase, opp]);

  // finish when both done
  useEffect(() => {
    if (phase === "waiting" && (opp?.done || oppGone)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhase("done");
    }
  }, [phase, opp, oppGone]);

  const oppScore = opp?.score ?? 0;
  const outcome: "win" | "lose" | "draw" =
    myScore > oppScore ? "win" : myScore < oppScore ? "lose" : "draw";

  // record to leaderboard once
  useEffect(() => {
    if (phase !== "done" || recorded.current || !profile) return;
    recorded.current = true;
    if (!firebaseConfigured) return;
    const won = outcome === "win";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSave("saving");
    recordGame(profile, myScore, won, "battle")
      .then((position) => { setRank(position); setSave("saved"); })
      .catch(() => setSave("error"));
  }, [phase, profile, outcome, myScore]);

  const onAnswer = useCallback(
    (i: number, _r: AnswerResult, total: number, all: AnswerResult[]) => {
      writeProgress(matchId, uid, {
        index: i + 1,
        score: total,
        correct: all.filter((x) => x.correct).length,
        done: false,
      }).catch(() => {});
    },
    [matchId, uid]
  );

  const onFinish = useCallback(
    (results: AnswerResult[], total: number) => {
      setMyResults(results);
      setMyScore(total);
      setPhase("waiting");
      writeProgress(matchId, uid, {
        index: results.length,
        score: total,
        correct: results.filter((x) => x.correct).length,
        done: true,
      }).catch(() => {});
    },
    [matchId, uid]
  );

  const resetAll = () => {
    recorded.current = false;
    setMatchId("");
    setMatch(null);
    setOpp(null);
    setOppGone(false);
    setMyResults([]);
    setMyScore(0);
    setSave("idle");
    setRank(null);
    setPhase("setup");
  };

  if (!loaded) return null;
  if (!profile) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="text-slate-600">Tell us your church first.</p>
        <Link href="/" className="rounded-2xl bg-indigo-600 px-6 py-3 font-bold text-white">Set up</Link>
      </div>
    );
  }

  if (!firebaseConfigured) {
    return (
      <div className="flex flex-1 flex-col">
        <TopBar title="Church Friendlies Battle" />
        <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">
          Online battles need Firebase. Add your Firebase keys to <code>.env.local</code> (see README).
        </p>
      </div>
    );
  }

  // ── VS screen ──
  if (phase === "vs" && oppInfo) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <PlayerBadge label="You" denom={profile.denomAbbr} loc={match!.info[uid].location} cls="bg-indigo-600 text-white" />
        <span className="animate-pop text-5xl font-black text-amber-500">VS</span>
        <PlayerBadge label="Opponent" denom={oppInfo.denomAbbr} loc={oppInfo.location} cls="bg-amber-400 text-indigo-950" />
        <p className="text-slate-500">
          Starting in <b key={vsCount} className="animate-pop inline-block text-2xl text-indigo-600">{vsCount}</b>
        </p>
      </div>
    );
  }

  // ── playing ──
  if (phase === "playing" && match) {
    return (
      <QuizRunner
        questionIds={match.questionIds}
        seed={match.seed}
        onAnswer={onAnswer}
        onFinish={onFinish}
        topSlot={<OpponentStrip denom={oppInfo?.denomAbbr ?? "Opponent"} progress={opp} />}
      />
    );
  }

  // ── waiting for opponent ──
  if (phase === "waiting") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <span className="text-6xl">⏳</span>
        <h2 className="text-xl font-black text-slate-800">You scored {myScore}!</h2>
        <p className="text-slate-500">Waiting for your opponent ({oppInfo?.denomAbbr}) to finish…</p>
        <div className="w-full"><OpponentStrip denom={oppInfo?.denomAbbr ?? "Opponent"} progress={opp} /></div>
      </div>
    );
  }

  // ── results ──
  if (phase === "done") {
    const title = outcome === "win" ? "Victory! 🏆" : outcome === "lose" ? "Good fight! 🙏" : "It’s a draw! 🤝";
    return (
      <div className="flex flex-col gap-4">
        <TopBar title="Church Friendlies Battle — Results" />
        <div className="animate-pop rounded-3xl bg-indigo-600 p-5 text-center text-white shadow-lg shadow-indigo-200">
          <p className="text-3xl font-black">{title}</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/15 p-3">
              <p className="text-xs text-indigo-200">You · {profile.denomAbbr}</p>
              <p className="text-3xl font-black">{myScore}</p>
            </div>
            <div className="rounded-2xl bg-white/15 p-3">
              <p className="truncate text-xs text-indigo-200">Opponent · {oppInfo?.denomAbbr}</p>
              <p className="text-3xl font-black">{oppScore}</p>
            </div>
          </div>
          {oppGone && !opp?.done && <p className="mt-3 text-xs text-indigo-100">Opponent left the battle.</p>}
        </div>
        <SaveStatus state={save} rank={rank} church={profile.denomName} />
        <div className="grid grid-cols-2 gap-3">
          <button onClick={resetAll} className="h-12 rounded-2xl bg-amber-400 font-extrabold text-indigo-950 active:scale-[0.98]">
            Battle again
          </button>
          <Link href="/" className="flex h-12 items-center justify-center rounded-2xl bg-white font-extrabold text-slate-700 ring-1 ring-slate-200">
            Home
          </Link>
        </div>
        <h3 className="mt-2 font-extrabold text-slate-700">Your answers</h3>
        <AnswerReview results={myResults} />
      </div>
    );
  }

  // ── setup / searching ──
  return (
    <div className="flex flex-1 flex-col">
      <TopBar title="Church Friendlies Battle" />
      {phase === "searching" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <div className="relative flex h-32 w-32 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-indigo-300 opacity-40" />
            <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-indigo-600 text-4xl">🌍</span>
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800">Finding a believer…</h2>
            <p className="mt-1 text-sm text-slate-500">
              {sameDenomOnly ? `Looking for ${profile.denomAbbr} members` : "Searching worldwide"} · {searchSecs}s
            </p>
          </div>
          {searchSecs > 45 && (
            <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">
              Few players online right now. Invite a friend to open Church Friendlies, or try{" "}
              <Link href="/solo" className="font-bold underline">Solo Walk</Link>.
            </p>
          )}
          <button onClick={cancelSearch} className="h-12 w-full rounded-2xl bg-slate-200 font-bold text-slate-700">
            Cancel
          </button>
        </div>
      ) : (
        <div className="animate-fade-in flex flex-1 flex-col gap-5">
          <div className="text-center">
            <span className="text-6xl">⚔️</span>
            <p className="mt-2 text-slate-500">
              Get paired with another player. You both answer the same {QUESTIONS_PER_GAME} timed questions. Highest score wins!
            </p>
          </div>

          <div className="grid gap-3">
            <p className="text-sm font-bold text-slate-700">Who do you want to face?</p>
            <OptionCard
              active={!sameDenomOnly}
              onClick={() => setSameDenomOnly(false)}
              title="🌍 Anyone, anywhere"
              desc="Church vs church! Fastest match."
            />
            <OptionCard
              active={sameDenomOnly}
              onClick={() => setSameDenomOnly(true)}
              title={`⛪ Only ${profile.denomAbbr} members`}
              desc="Friendly battle within your church family."
            />
          </div>

          {error && <p className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

          <button
            onClick={startSearch}
            className="mt-auto h-14 w-full rounded-2xl bg-indigo-600 text-lg font-extrabold text-white shadow-md shadow-indigo-200 active:scale-[0.98]"
          >
            Find opponent
          </button>
        </div>
      )}
    </div>
  );
}

function OptionCard({ active, onClick, title, desc }: { active: boolean; onClick: () => void; title: string; desc: string }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-2xl p-4 text-left ring-2 transition ${active ? "bg-indigo-50 ring-indigo-500" : "bg-white ring-slate-200"}`}
    >
      <p className="font-extrabold text-slate-800">{title}</p>
      <p className="text-sm text-slate-500">{desc}</p>
    </button>
  );
}

function PlayerBadge({ label, denom, loc, cls }: { label: string; denom: string; loc: string; cls: string }) {
  return (
    <div className={`animate-fade-in w-full rounded-3xl p-5 shadow-md ${cls}`}>
      <p className="text-xs font-bold uppercase tracking-wider opacity-70">{label}</p>
      <p className="mt-1 text-2xl font-black">⛪ {denom}</p>
      <p className="text-sm opacity-80">📍 {loc}</p>
    </div>
  );
}

function OpponentStrip({ denom, progress }: { denom: string; progress: PlayerProgress | null }) {
  const answered = progress?.index ?? 0;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-amber-100 px-4 py-2 text-sm">
      <span className="font-bold text-amber-900">🆚 {denom}</span>
      <div className="flex flex-1 gap-1">
        {Array.from({ length: QUESTIONS_PER_GAME }).map((_, i) => (
          <span key={i} className={`h-2 flex-1 rounded-full ${i < answered ? "bg-amber-500" : "bg-amber-200"}`} />
        ))}
      </div>
      <span className="font-black tabular-nums text-amber-900">{progress?.score ?? 0}</span>
    </div>
  );
}
