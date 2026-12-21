"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import QuizRunner, { type AnswerResult } from "@/components/QuizRunner";
import { SaveStatus } from "@/components/AnswerReview";
import ResultExtras from "@/components/ResultExtras";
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
import { QUESTIONS_PER_GAME, type Difficulty } from "@/lib/questions";

import { LevelPicker, LevelFeedback, readProgress, saveLevelResult } from "@/components/LevelExperience";

type Phase = "setup" | "searching" | "vs" | "playing" | "waiting" | "done";

const PER_QUESTION_MAX_MS = 17_200;

export default function BattlePage() {
  const { profile, loaded } = useProfile();
  const [level, setLevel] = useState<Difficulty>("easy");
  const [progress, setProgress] = useState(readProgress);
  const [phase, setPhase] = useState<Phase>("setup");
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
        (id, myUid) => {
          setUid(myUid);
          setMatchId(id);
        },
        (e) => {
          console.error(e);
          setError("Connection problem. Please try again.");
          setPhase("setup");
        },
        level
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
    recordGame(profile, myScore, won, "battle", match?.level ?? level)
      .then((position) => { setRank(position); setSave("saved"); })
      .catch(() => setSave("error"));
  }, [phase, profile, outcome, myScore, match, level]);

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
      setProgress(saveLevelResult(match?.level ?? level, results.filter(r => r.correct).length));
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
    [matchId, uid, match, level]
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
        topSlot={(score) => <BattleScoreboard yourScore={score} opponent={oppInfo?.denomAbbr ?? "Opponent"} progress={opp} />}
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
        <div className="w-full"><BattleScoreboard yourScore={myScore} opponent={oppInfo?.denomAbbr ?? "Opponent"} progress={opp} /></div>
      </div>
    );
  }

  // ── results ──
  if (phase === "done") {
    const title = outcome === "win" ? "You won!" : outcome === "lose" ? "Opponent wins" : "It’s a draw!";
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
        <LevelFeedback level={match?.level ?? level} correct={myResults.filter(r => r.correct).length} progress={progress} onChoose={d => { resetAll(); setLevel(d); }} />
        <SaveStatus state={save} rank={rank} church={profile.denomName} />
        <div className="grid grid-cols-2 gap-3">
          <button onClick={resetAll} className="h-12 rounded-2xl bg-amber-400 font-extrabold text-indigo-950 active:scale-[0.98]">
            Battle again
          </button>
          <Link href="/" className="flex h-12 items-center justify-center rounded-2xl bg-white font-extrabold text-slate-700 ring-1 ring-slate-200">
            Home
          </Link>
        </div>
        <ResultExtras results={myResults} profile={profile} />
      </div>
    );
  }

  // ── setup / searching ──
  return (
    <div className="flex flex-1 flex-col">
      <TopBar title="Church Friendlies Battle" />
      {phase === "setup" && <LevelPicker value={level} onChange={setLevel} />}
      {phase === "searching" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <div className="search-arena w-full max-w-xl rounded-3xl px-5 py-10">
            <div className="search-orbit mx-auto" aria-hidden>
              <span className="search-satellite satellite-one">✦</span>
              <span className="search-satellite satellite-two">✧</span>
              <span className="search-satellite satellite-three">✦</span>
              <span className="search-globe">🌍</span>
            </div>
            <h2 className="mt-6 text-2xl font-black text-slate-800">Finding your challenger</h2>
            <p className="mt-2 text-sm text-slate-600" role="status">Searching across churches<span className="search-dots">…</span></p>
            <p className="mt-4 inline-block rounded-full bg-indigo-600 px-4 py-1 text-sm font-bold text-white">{searchSecs}s waiting</p>
            <p className="mt-5 text-sm text-slate-600"> {[
              "A fresh set of Bible questions awaits.",
              "Your answers help your church climb.",
              "A friendly challenge could be moments away.",
            ][Math.floor(searchSecs / 8) % 3]}</p>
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

          <p className="rounded-2xl bg-white p-4 text-center text-sm font-semibold text-slate-600 ring-1 ring-slate-200">
            You’ll be matched with a player from a different denomination.
          </p>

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

function PlayerBadge({ label, denom, loc, cls }: { label: string; denom: string; loc: string; cls: string }) {
  return (
    <div className={`animate-fade-in w-full rounded-3xl p-5 shadow-md ${cls}`}>
      <p className="text-xs font-bold uppercase tracking-wider opacity-70">{label}</p>
      <p className="mt-1 text-2xl font-black">⛪ {denom}</p>
      <p className="text-sm opacity-80">📍 {loc}</p>
    </div>
  );
}

function BattleScoreboard({ yourScore, opponent, progress }: { yourScore: number; opponent: string; progress: PlayerProgress | null }) {
  const answered = progress?.index ?? 0;
  return (
    <section aria-label="Live battle scores" aria-live="polite" className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
        <div className="rounded-xl bg-indigo-600 px-2 py-2 text-white">
          <p className="text-xs font-bold">You</p>
          <p className="text-3xl font-black tabular-nums">{yourScore}</p>
        </div>
        <span className="text-sm font-black text-slate-500">VS</span>
        <div className="rounded-xl bg-amber-100 px-2 py-2 text-amber-900">
          <p className="truncate text-xs font-bold">{opponent}</p>
          <p className="text-3xl font-black tabular-nums">{progress?.score ?? 0}</p>
        </div>
      </div>
      <div className="mt-2 flex gap-1" aria-label={`Opponent answered ${answered} of ${QUESTIONS_PER_GAME} questions`}>
        {Array.from({ length: QUESTIONS_PER_GAME }).map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < answered ? "bg-amber-500" : "bg-slate-200"}`} />
        ))}
      </div>
    </section>
  );
}
