"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import QuizRunner, { type AnswerResult } from "@/components/QuizRunner";
import { SaveStatus } from "@/components/AnswerReview";
import ResultExtras from "@/components/ResultExtras";
import GameSetup from "@/components/GameSetup";
import ShareInvite from "@/components/ShareInvite";
import DuelHistory from "@/components/DuelHistory";
import DuelCard from "@/components/DuelCard";
import DuelReview from "@/components/DuelReview";
import SectionArt from "@/components/SectionArt";
import { savePlayerProfile } from "@/lib/player-profile";
import TopBar from "@/components/TopBar";
import RoundActions from "@/components/RoundActions";
import GameMenuLink from "@/components/GameMenuLink";
import { useProfile } from "@/lib/profile";
import { ensureSignedIn, firebaseConfigured } from "@/lib/firebase";
import { validChallengeId } from "@/lib/challenges";
import {
  joinQueue,
  subscribeMatch,
  subscribeProgress,
  type MatchDoc,
  type PlayerProgress,
} from "@/lib/matchmaking";
import { BATTLE_REVEAL_MS, BATTLE_START_DELAY_MS } from "@/lib/battle-timing";
import { finishGame } from "@/lib/leaderboard";
import { gameRequest } from "@/lib/game-client";
import { QUESTIONS_PER_GAME, LEVEL_INFO, TIME_LIMIT, type Difficulty } from "@/lib/questions";

import { LevelFeedback, readProgress, saveLevelResult } from "@/components/LevelExperience";

type Phase = "setup" | "searching" | "consent" | "vs" | "playing" | "waiting" | "done";
type Consent = { accepted: string[]; declined: boolean; startsAt: number | null };
type Rematch = { available: boolean; accepted: string[]; declined: boolean; matchId: string | null };

export default function BattlePage() {
  const router = useRouter();
  const { profile, loaded, setProfile } = useProfile();
  const [level, setLevel] = useState<Difficulty>("easy");
  const [nextLevel, setNextLevel] = useState<Difficulty | null>(null);
  const [progress, setProgress] = useState(readProgress);
  const [phase, setPhase] = useState<Phase>("setup");
  const [error, setError] = useState<string | null>(null);
  const [searchSecs, setSearchSecs] = useState(0);
  const [uid, setUid] = useState("");
  const [matchId, setMatchId] = useState("");
  const [match, setMatch] = useState<MatchDoc | null>(null);
  const [opp, setOpp] = useState<PlayerProgress | null>(null);
  const [oppGone, setOppGone] = useState(false);
  const [vsCount, setVsCount] = useState(6);
  const [myResults, setMyResults] = useState<AnswerResult[]>([]);
  const [myScore, setMyScore] = useState(0);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error" | "offline">("idle");
  const [rank, setRank] = useState<number | null>(null);
  const cancelRef = useRef<(() => void) | null>(null);
  const searchGeneration = useRef(0);
  const recorded = useRef(false);
  const [roundId, setRoundId] = useState("");
  const [consent, setConsent] = useState<Consent | null>(null);
  const [consentStart, setConsentStart] = useState<number | null>(null);
  const [consentBusy, setConsentBusy] = useState(false);
  const [consentError, setConsentError] = useState("");
  const [rematchInfo, setRematchInfo] = useState<Rematch | null>(null);
  const [rematchBusy, setRematchBusy] = useState(false);
  const [rematchError, setRematchError] = useState("");
  const rematchRevision = useRef(0);

  const oppUid = match?.players.find((p) => p !== uid) ?? "";
  const oppInfo = match && oppUid ? match.info[oppUid] : null;
  const startsAt = consentStart ?? match?.startsAt?.toMillis() ?? (match?.createdAt ? match.createdAt.toMillis() + BATTLE_START_DELAY_MS : undefined);

  useEffect(() => {
    if (!loaded || !profile || !firebaseConfigured) return;
    const id = new URLSearchParams(window.location.search).get("match");
    if (!id || !validChallengeId(id)) return;
    let active = true;
    ensureSignedIn().then(user => {
      if (active) { setUid(user.uid); setMatchId(id); setPhase("searching"); }
    }).catch(() => { if (active) setError("Could not open the challenge."); });
    return () => { active = false; };
  }, [loaded, profile]);

  // ── matchmaking ──
  const startSearch = async (differentDenomOnly = false, searchLevel = level) => {
    if (!profile) return;
    const generation = ++searchGeneration.current;
    setError(null);
    setSearchSecs(0);
    setPhase("searching");
    try {
      const cancel = await joinQueue(
        profile,
        (id, myUid) => {
          if (generation !== searchGeneration.current) return;
          setUid(myUid);
          setMatchId(id);
        },
        (e) => {
          if (generation !== searchGeneration.current) return;
          console.error(e);
          searchGeneration.current++;
          cancelRef.current?.();
          cancelRef.current = null;
          setError("Connection problem. Please try again.");
          setPhase("setup");
        },
        searchLevel,
        differentDenomOnly
      );
      if (generation !== searchGeneration.current) cancel();
      else cancelRef.current = cancel;
    } catch (e) {
      if (generation !== searchGeneration.current) return;
      console.error(e);
      setError("Couldn’t join matchmaking. Check your connection and Firebase setup.");
      setPhase("setup");
    }
  };

  const cancelSearch = () => {
    searchGeneration.current++;
    cancelRef.current?.();
    cancelRef.current = null;
    setMatchId(""); setMatch(null);
    if (new URLSearchParams(window.location.search).has("match")) router.replace("/battle");
    setPhase("setup");
  };

  useEffect(() => () => { searchGeneration.current++; cancelRef.current?.(); }, []);

  useEffect(() => {
    if (phase !== "searching") return;
    const t = setInterval(() => setSearchSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // ── match subscriptions ──
  useEffect(() => {
    if (!matchId) return;
    return subscribeMatch(matchId, setMatch, () => {
      cancelRef.current?.();
      cancelRef.current = null;
      setError("This match could not be opened. Check the invite or your connection.");
      setMatchId(""); setPhase("setup");
    });
  }, [matchId]);

  useEffect(() => {
    if (!matchId || !oppUid) return;
    return subscribeProgress(matchId, oppUid, setOpp);
  }, [matchId, oppUid]);

  // once match doc loads: show VS screen, announce presence, countdown
  useEffect(() => {
    if (!match || !uid || !startsAt || phase !== "searching") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVsCount(Math.max(0, Math.ceil((startsAt - Date.now()) / 1000)));
    setPhase(!match.startsAt && (match.kind === "friendly" || match.info[uid]?.denomKey === oppInfo?.denomKey) ? "consent" : "vs");
  }, [match, uid, phase, matchId, startsAt, oppInfo?.denomKey]);

  useEffect(() => {
    if (phase !== "consent" || !matchId) return;
    let active = true;
    let pending = false;
    const poll = async () => {
      if (pending) return;
      pending = true;
      try {
        const result = await gameRequest<Consent>({ action: "battle-consent", matchId, decision: "status" });
        if (!active) return;
        setConsent(result); setConsentError("");
        if (result.startsAt && !result.declined) { setConsentStart(result.startsAt); setPhase("vs"); }
      } catch (e) { if (active) setConsentError(e instanceof Error ? e.message : "Could not check the match."); }
      finally { pending = false; }
    };
    void poll();
    const timer = setInterval(poll, 1500);
    return () => { active = false; clearInterval(timer); };
  }, [phase, matchId]);

  const respondToBattle = async (decision: "accept" | "decline") => {
    if (consentBusy) return;
    setConsentBusy(true); setConsentError("");
    try {
      const result = await gameRequest<Consent>({ action: "battle-consent", matchId, decision });
      setConsent(result);
      if (result.startsAt && !result.declined) { setConsentStart(result.startsAt); setPhase("vs"); }
      if (decision === "decline" && result.declined) {
        if (match?.kind === "friendly") cancelSearch();
        else rematch();
      }
    } catch (e) { setConsentError(e instanceof Error ? e.message : "Could not update the match."); }
    finally { setConsentBusy(false); }
  };
  const rematch = () => {
    const searchLevel = match?.level ?? level;
    cancelSearch();
    setConsent(null); setConsentStart(null); setConsentError("");
    setLevel(searchLevel);
    void startSearch(true, searchLevel);
  };

  useEffect(() => {
    if (phase !== "done" || !matchId || !opp?.done) return;
    let active = true;
    let pending = false;
    const poll = async () => {
      if (pending) return;
      pending = true;
      const revision = rematchRevision.current;
      try {
        const result = await gameRequest<Rematch>({ action: "battle-rematch", matchId, decision: "status" });
        if (active && revision === rematchRevision.current) {
          setRematchInfo(result); setRematchError("");
          if (result.declined || result.matchId || !result.available) clearInterval(timer);
        }
      } catch (e) {
        if (active && revision === rematchRevision.current) setRematchError(e instanceof Error ? e.message : "Could not check the rematch.");
      } finally { pending = false; }
    };
    const timer = setInterval(poll, 4000);
    void poll();
    return () => { active = false; clearInterval(timer); };
  }, [phase, matchId, opp?.done]);

  const respondToRematch = async (decision: "accept" | "decline") => {
    if (rematchBusy) return;
    rematchRevision.current++;
    setRematchBusy(true); setRematchError("");
    try {
      setRematchInfo(await gameRequest<Rematch>({ action: "battle-rematch", matchId, decision }));
    } catch (e) { setRematchError(e instanceof Error ? e.message : "Could not update the rematch."); }
    finally { setRematchBusy(false); }
  };

  useEffect(() => {
    if (phase !== "done" || !rematchInfo?.matchId || save !== "saved") return;
    const nextId = rematchInfo.matchId;
    const timer = setTimeout(() => {
      recorded.current = false;
      setRoundId(""); setMatch(null); setOpp(null); setOppGone(false);
      setMyResults([]); setMyScore(0); setSave("idle"); setRank(null);
      setConsent(null); setConsentStart(null); setConsentError("");
      setRematchInfo(null); setRematchError(""); setNextLevel(null);
      setMatchId(nextId); setPhase("searching");
      router.replace(`/battle?match=${nextId}`);
    }, 0);
    return () => clearTimeout(timer);
  }, [phase, rematchInfo?.matchId, save, router]);

  useEffect(() => {
    if (phase !== "vs") return;
    if (startsAt === undefined) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((startsAt - Date.now()) / 1000));
      setVsCount(remaining);
      if (remaining === 0) setPhase("playing");
    };
    tick();
    const t = setInterval(tick, 200);
    return () => clearInterval(t);
  }, [phase, startsAt]);

  // opponent inactivity timeout (only while we wait for them)
  useEffect(() => {
    if (phase !== "waiting" || opp?.done || startsAt === undefined) return;
    const remaining = Math.max(0, startsAt + QUESTIONS_PER_GAME * TIME_LIMIT[match?.level ?? level] * 1000
      + (QUESTIONS_PER_GAME - 1) * BATTLE_REVEAL_MS + 10_000 - Date.now());
    const t = setTimeout(() => setOppGone(true), remaining);
    return () => clearTimeout(t);
  }, [phase, opp?.done, startsAt, match?.level, level]);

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
    if (phase !== "done" || recorded.current || !profile || !roundId || (oppGone && !opp?.done)) return;
    recorded.current = true;
    if (!firebaseConfigured) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSave("saving");
    finishGame(roundId)
      .then((position) => { setRank(position); setSave("saved"); })
      .catch(() => setSave("error"));
  }, [phase, profile, roundId, oppGone, opp?.done]);

  const onFinish = useCallback(
    (results: AnswerResult[], total: number, id: string) => {
      setRoundId(id);
      setProgress(saveLevelResult(match?.level ?? level, results.filter(r => r.correct).length));
      setMyResults(results);
      setMyScore(total);
      setPhase("waiting");
    },
    [match, level]
  );

  const resetAll = () => {
    setLevel(nextLevel ?? match?.level ?? level);
    setNextLevel(null);
    if (new URLSearchParams(window.location.search).has("match")) router.replace("/battle");
    recorded.current = false;
    setRoundId("");
    setMatchId("");
    setMatch(null);
    setConsent(null); setConsentStart(null); setConsentError("");
    setOpp(null);
    setOppGone(false);
    setMyResults([]);
    setMyScore(0);
    setSave("idle");
    setRank(null);
    setRematchInfo(null); setRematchError(""); rematchRevision.current++;
    setPhase("setup");
  };

  if (!loaded) return null;
  if (!profile) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <TopBar title="Church Battle" />
        <GameMenuLink />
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
  const versus = phase === "vs" && oppInfo ? (
      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <PlayerBadge label={profile.displayName ? `You · ${profile.displayName}` : "You"} denom={profile.denomAbbr} loc={match!.info[uid].location} cls="bg-indigo-600 text-white" />
        <span className="animate-pop text-5xl font-black text-amber-500">VS</span>
        <PlayerBadge label={oppInfo.displayName ?? "Opponent"} denom={oppInfo.denomAbbr} loc={oppInfo.location} cls="bg-amber-400 text-indigo-950" />
        <p className="text-slate-500">
          Starting in <b key={vsCount} className="animate-pop inline-block text-2xl text-indigo-600">{vsCount}</b>
        </p>
      </div>
  ) : undefined;

  // ── playing ──
  if (phase === "consent") return <div className="mx-auto grid w-full max-w-xl gap-4">
    <TopBar title="Church Battle" />
    <section className="battle-consent-card">
      <SectionArt kind="rivals" className="battle-consent-art" />
      <p className="feature-eyebrow">{match?.kind === "friendly" ? "Friend challenge" : "Match found"}</p>
      <h2>{match?.kind === "friendly" ? "Ready for your duel?" : "Same denomination"}</h2>
      {match?.kind === "friendly" ? <p>Play five questions with <strong>{oppInfo?.displayName ?? "your friend"}</strong>. Both players must confirm. Church rankings stay unchanged.</p>
        : <p>You and your opponent play for <strong>{profile.denomName}</strong>. For each question you both miss, your denomination loses {LEVEL_INFO[match?.level ?? level].weight} point{LEVEL_INFO[match?.level ?? level].weight === 1 ? "" : "s"}.</p>}
      {consent?.declined ? <p role="status">Your opponent chose to find another match.</p>
        : consent?.accepted.includes(uid) ? <p role="status">Waiting for your opponent to confirm…</p> : null}
      {consentError && <p role="alert" className="admin-error">{consentError}</p>}
      <div className="battle-consent-actions">
        {!consent?.declined && !consent?.accepted.includes(uid) &&
          <button className="compact-button compact-primary" disabled={consentBusy || !consent} onClick={() => void respondToBattle("accept")}>Continue battle</button>}
        {consent?.declined || consentError
          ? <button className="compact-button" disabled={consentBusy} onClick={match?.kind === "friendly" ? cancelSearch : rematch}>{match?.kind === "friendly" ? "Back to battles" : "Find another opponent"}</button>
          : <button className="compact-button" disabled={consentBusy || !consent} onClick={() => void respondToBattle("decline")}>{match?.kind === "friendly" ? "Decline" : "Rematch"}</button>}
      </div>
    </section>
  </div>;

  if ((phase === "vs" || phase === "playing") && match) {
    return (
      <QuizRunner
        level={match.level ?? level}
        profile={profile}
        matchId={matchId}
        opponent={{ name: oppInfo?.denomName ?? "Opponent", answered: opp?.index ?? 0 }}
        waitingSlot={versus}
        onFinish={onFinish}
        topSlot={(score) => <BattleScoreboard yourScore={score} opponent={oppInfo?.denomAbbr ?? "Opponent"} progress={opp} />}
      />
    );
  }

  // ── waiting for opponent ──
  if (phase === "waiting") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <GameMenuLink />
        <span className="text-6xl">⏳</span>
        <h2 className="text-xl font-black text-slate-800">You scored {myScore}!</h2>
        <p className="text-slate-500">Waiting for your opponent ({oppInfo?.denomAbbr}) to finish…</p>
        <div className="w-full"><BattleScoreboard yourScore={myScore} opponent={oppInfo?.denomAbbr ?? "Opponent"} progress={opp} /></div>
      </div>
    );
  }

  // ── results ──
  if (phase === "done") {
    const incomplete = oppGone && !opp?.done;
    const title = incomplete ? "Battle ended" : outcome === "win" ? "You won!" : outcome === "lose" ? "Opponent wins" : "It’s a draw!";
    return (
      <div className="flex flex-col gap-4">
        <TopBar title="Church Friendlies Battle — Results" />
        <div className="animate-pop rounded-3xl bg-indigo-600 p-5 text-center text-white shadow-lg shadow-indigo-200">
          <SectionArt kind="standing" className="result-art" />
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
        {match?.kind === "friendly" && !incomplete && save === "saved" &&
          <section className="duel-result-card">
            <h2>Share your duel</h2>
            <p>Correct answers · {myResults.filter(r => r.correct).length}/5 against {Math.round(oppScore / LEVEL_INFO[match.level ?? level].weight)}/5</p>
            <DuelCard kind="result" title={title} detail={`${myResults.filter(r => r.correct).length}/5 vs ${Math.round(oppScore / LEVEL_INFO[match.level ?? level].weight)}/5 · Friendly duel`} />
          </section>}
        {match?.kind === "friendly" && !incomplete && save === "saved" && <DuelReview matchId={matchId} />}
        {!incomplete && opp?.done && <section className="round-actions" aria-label="Rematch with this opponent">
          <h2 className="round-actions-title">Rematch with this opponent</h2>
          <p className="text-sm text-slate-600">Play another five-question round at {LEVEL_INFO[match?.level ?? level].name}. Both players must agree.</p>
          {rematchError && <p role="alert" className="admin-error">{rematchError}</p>}
          {rematchInfo?.declined ? <p role="status">The rematch was declined.</p>
            : rematchInfo?.matchId ? <p role="status">Rematch accepted. Preparing your battle…</p>
            : rematchInfo?.available === false ? <p role="status">This rematch is no longer available.</p>
            : rematchInfo?.accepted.includes(uid) ? <>
              <p role="status">Waiting for your opponent to accept…</p>
              <button className="compact-button" disabled={rematchBusy} onClick={() => void respondToRematch("decline")}>Cancel request</button>
            </>
            : rematchInfo?.available && <>
              {rematchInfo.accepted.length > 0 && <p role="status">Your opponent requested a rematch.</p>}
              <div className="compact-actions">
                <button className="compact-button compact-primary" disabled={rematchBusy || save !== "saved"} onClick={() => void respondToRematch("accept")}>
                  {rematchInfo.accepted.length ? "Accept rematch" : "Request rematch"}
                </button>
                {rematchInfo.accepted.length > 0 && <button className="compact-button" disabled={rematchBusy} onClick={() => void respondToRematch("decline")}>Decline</button>}
              </div>
            </>}
        </section>}
        <RoundActions level={nextLevel ?? match?.level ?? level} onLevel={setNextLevel} onReplay={resetAll} busy={save === "saving"} battle />
        <LevelFeedback level={match?.level ?? level} correct={myResults.filter(r => r.correct).length} progress={progress} />
        {incomplete ? <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          Your opponent didn’t finish. This battle wasn’t added to the church rankings.
        </p> : match?.kind === "friendly" && save === "saved" ? <p role="status" className="duel-history-summary">Duel saved to your history. Church rankings are unchanged.</p> : <SaveStatus state={save} rank={rank} church={profile.denomName} onRetry={() => {
          setSave("saving");
          finishGame(roundId).then(position => { setRank(position); setSave("saved"); }).catch(() => setSave("error"));
        }} />}
        <ResultExtras results={myResults} profile={profile} roundId={roundId} />
      </div>
    );
  }

  if (phase === "searching") return <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
    <TopBar title="Church Battle" />
    <section className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
      <div className="search-orbit mx-auto" aria-hidden><span className="search-globe">🌍</span></div>
      <h2 className="mt-4 text-2xl font-black text-slate-800">Finding your opponent</h2>
      <p role="status" className="mt-2 text-sm text-slate-600">Looking for a {LEVEL_INFO[level].name} player.</p>
      <p className="mt-3 text-sm font-bold text-indigo-600">{searchSecs}s elapsed</p>
      {searchSecs > 45 && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Matching can take longer when fewer players are online. You can cancel and try Solo Walk.</p>}
    </section>
    <button onClick={cancelSearch} className="min-h-12 rounded-2xl bg-slate-200 font-bold text-slate-700">Cancel search</button>
    <Link href="/solo" onClick={cancelSearch} className="text-center text-sm font-semibold text-indigo-600 underline">Play solo instead</Link>
  </div>;
  return <div className="duel-setup"><GameSetup mode="battle" level={level} onLevel={setLevel} onStart={() => void startSearch()} error={error}
    battleInvite={<ShareInvite profile={profile} onProfileChange={p => {
      setProfile(p);
      if (firebaseConfigured) void savePlayerProfile(p).catch(() => setError("Could not sync your player profile."));
    }} />} /><DuelHistory /></div>;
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
