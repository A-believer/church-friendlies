"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QuizRunner, { type AnswerResult } from "@/components/QuizRunner";
import TopBar from "@/components/TopBar";
import GameMenuLink from "@/components/GameMenuLink";
import { useProfile } from "@/lib/profile";
import { type Difficulty, LEVEL_INFO } from "@/lib/questions";
import { ensureSignedIn } from "@/lib/firebase";
import { QuizOption, QuizQuestionCard } from "@/components/QuizVisuals";
import { usePlayerLevel } from "@/lib/use-player-level";
import { DIFFICULTY_UNLOCK } from "@/lib/game-unlocks";

type Mode = "quickfire" | "team-rally" | "crown";
type Guest = { id: string; name: string };
type Turn = { guest: Guest; score: number; correct: number };
type RemotePlayer = { uid: string; name: string; team: number; online: boolean; score: number; correct: number; answered: boolean };
type RemoteQuestion = { index: number; total: number; question: string; options: string[]; deadline: number; startsAt: number; paused: boolean; remaining: number; reference: string; correctAnswer: string | null; revealed: boolean; answered: boolean; answer: { submitted: true; choice: string | null; correct: boolean | null; points: number } | null };
type PartyHistory = { playedAt: number; mode: Mode; players: Array<{ uid: string; name: string; score: number; correct: number; team: number }> };
type RemoteParty = { code: string; host: boolean; hostUid: string; mode: Mode; level: Difficulty; status: "lobby" | "playing" | "results"; players: RemotePlayer[]; question: RemoteQuestion | null; questionIndex: number; questionTotal: number; answeredCount: number; history: PartyHistory[]; roundNumber: number; serverNow: number };
async function partyRequest<T>(body: Record<string, unknown>): Promise<T> {
  const user = await ensureSignedIn();
  const token = await user.getIdToken();
  const response = await fetch("/api/party", { method: "POST", cache: "no-store", signal: AbortSignal.timeout(12000),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const result = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(result.error || "Party room unavailable.");
  return result;
}
const EMOJIS = ["🌟", "🦁", "🕊️", "🔥", "🌿", "👑", "⚡", "📖"];
const MODE_INFO: Record<Mode, { icon: string; name: string; tag: string; description: string; color: string }> = {
  quickfire: { icon: "⚡", name: "Quickfire", tag: "EVERYONE PLAYS", description: "Race through five questions together. Fast answers, a live leaderboard and one big winner.", color: "sun" },
  "team-rally": { icon: "🤝", name: "Team Rally", tag: "PLAY AS A TEAM", description: "Two teams answer from their own devices. Every correct answer lifts the whole team.", color: "mint" },
  crown: { icon: "👑", name: "Crown Chase", tag: "ONE CROWN · ONE WINNER", description: "Everyone takes the same five-question challenge. Top the live leaderboard and claim the crown.", color: "rose" },
};

export default function PartyPage({ initialMode = "quickfire", initialRoomCode = "" }: { initialMode?: Mode; initialRoomCode?: string }) {
  const router = useRouter();
  const { profile, loaded } = useProfile();
  const { level: playerLevel } = usePlayerLevel();
  const [phase, setPhase] = useState<"setup" | "ready" | "playing" | "results">("setup");
  const [mode] = useState<Mode>(initialMode);
  const [level, setLevel] = useState<Difficulty>("easy");
  const [guests, setGuests] = useState<Guest[]>([]);
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [active, setActive] = useState(0);
  const [error, setError] = useState("");
  const [roundKey, setRoundKey] = useState(0);
  const [playStyle, setPlayStyle] = useState<"shared" | "online">("shared");
  const [playerName, setPlayerName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [room, setRoom] = useState<RemoteParty | null>(null);
  const [remoteBusy, setRemoteBusy] = useState(false);
  const [myUid, setMyUid] = useState("");
  const [shareNote, setShareNote] = useState("");
  const [clockNow, setClockNow] = useState(0);
  const [serverOffset, setServerOffset] = useState(0);

  function updateRemote(next: RemoteParty) {
    setRoom(next); setServerOffset(Date.now() - next.serverNow); setClockNow(Date.now());
  }

  useEffect(() => {
    if (!loaded) return;
    let timer: ReturnType<typeof setTimeout>;
    try {
      const saved = JSON.parse(localStorage.getItem("faithclash.party.guests.v1") ?? "[]") as unknown;
      if (Array.isArray(saved)) timer = setTimeout(() => setGuests(saved.filter((g): g is Guest => Boolean(g && typeof g.id === "string" && typeof g.name === "string")).slice(0, 8)), 0);
    } catch { /* start with an empty guest list */ }
    return () => clearTimeout(timer);
  }, [loaded]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const invited = new URLSearchParams(window.location.search).get("room");
    if (invited && /^[A-HJ-NP-Z2-9]{6}$/i.test(invited)) timer = setTimeout(() => { setRoomCode(invited.toUpperCase()); setPlayStyle("online"); }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!initialRoomCode || !/^[A-HJ-NP-Z2-9]{6}$/i.test(initialRoomCode)) return;
    let active = true;
    void partyRequest<RemoteParty>({ action: "state", code: initialRoomCode.toUpperCase() }).then(async current => {
      if (!active) return;
      updateRemote(current); setRoomCode(current.code); setMyUid((await ensureSignedIn()).uid);
    }).catch(e => { if (active) {
      setRoomCode(initialRoomCode.toUpperCase()); setPlayStyle("online");
      setError(e instanceof Error && e.message.includes("Join this party before opening") ? "Enter your name and join this room." : e instanceof Error ? e.message : "Could not reopen this room.");
    } });
    return () => { active = false; };
  }, [initialRoomCode]);

  useEffect(() => {
    if (!room?.code) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try { const next = await partyRequest<RemoteParty>({ action: "state", code: room.code }); if (active) { updateRemote(next); setError(""); } }
      catch (e) { if (active) {
        const message = e instanceof Error ? e.message : "Room connection interrupted.";
        if (message.includes("Join this party before opening")) {
          setRoom(null); setError("The host removed you from the room.");
          const url = new URL(window.location.href); url.search = ""; window.history.replaceState(null, "", url);
        } else setError(message);
      } }
      finally { if (active) timer = setTimeout(poll, 1600); }
    };
    timer = setTimeout(poll, 1200);
    return () => { active = false; clearTimeout(timer); };
  }, [room?.code]);

  useEffect(() => {
    if (!room?.code) return;
    let active = true;
    const heartbeat = async () => {
      try {
        const next = await partyRequest<RemoteParty>({ action: "heartbeat", code: room.code });
        if (active) updateRemote(next);
      } catch { /* the room poll will surface a persistent connection error */ }
    };
    const timer = setInterval(heartbeat, 8000);
    return () => { active = false; clearInterval(timer); };
  }, [room?.code]);

  useEffect(() => {
    if (room?.status !== "playing") return;
    const timer = setInterval(() => setClockNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [room?.status]);

  const allPlayers: Guest[] = [{ id: "party-host", name: profile?.displayName || "Host" }, ...guests];
  const ordered = allPlayers;
  const activeGuest = ordered[active];
  const teamScore = (team: number) => turns.reduce((sum, turn) => sum + (allPlayers.findIndex(g => g.id === turn.guest.id) % 2 === team ? turn.score : 0), 0);
  const top = [...turns].sort((a, b) => b.score - a.score)[0];

  function saveGuests(next: Guest[]) {
    setGuests(next);
    localStorage.setItem("faithclash.party.guests.v1", JSON.stringify(next));
  }
  function addGuest() {
    const name = draft.trim().slice(0, 24);
    if (!name || guests.length >= 8 || guests.some(g => g.name.toLocaleLowerCase() === name.toLocaleLowerCase())) return;
    saveGuests([...guests, { id: crypto.randomUUID(), name }]); setDraft("");
  }
  function startParty() {
    if (!profile || guests.length < 2) return;
    setError("");
    setTurns([]); setActive(0); setRoundKey(k => k + 1); setPhase("ready");
  }
  function beginTurn() { setPhase("playing"); }
  function finishTurn(results: AnswerResult[], score: number) {
    if (!activeGuest) return;
    const correct = results.filter(r => r.correct).length;
    setTurns(old => [...old, { guest: activeGuest, score, correct }]);
    if (active + 1 >= ordered.length) setPhase("results");
    else { setActive(v => v + 1); setRoundKey(k => k + 1); setPhase("ready"); }
  }
  function replay() { setTurns([]); setActive(0); setRoundKey(k => k + 1); setPhase("ready"); }
  async function createOnlineRoom() {
    if (!(playerName || profile?.displayName || "").trim()) { setError("Add your name so friends know who is hosting."); return; }
    setRemoteBusy(true); setError("");
    try {
      const created = await partyRequest<RemoteParty>({ action: "create", name: playerName || profile?.displayName || "Host", mode, level });
      updateRemote(created); setRoomCode(created.code); setMyUid((await ensureSignedIn()).uid);
      router.replace(`/party/room/${created.code}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create the party room."); }
    finally { setRemoteBusy(false); }
  }
  async function joinOnlineRoom() {
    if (!(playerName || profile?.displayName || "").trim()) { setError("Enter your name before joining."); return; }
    setRemoteBusy(true); setError("");
    try {
      const joined = await partyRequest<RemoteParty>({ action: "join", code: roomCode.trim().toUpperCase(), name: playerName || profile?.displayName || "Player" });
      updateRemote(joined); setRoomCode(joined.code); setMyUid((await ensureSignedIn()).uid);
      router.replace(`/party/room/${joined.code}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not join the party room."); }
    finally { setRemoteBusy(false); }
  }
  async function roomAction(action: string, payload: Record<string, unknown> = {}) {
    if (!room) return;
    setRemoteBusy(true); setError("");
    try { const next = await partyRequest<RemoteParty>({ action, code: room.code, ...payload }); updateRemote(next); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update the party room."); }
    finally { setRemoteBusy(false); }
  }
  async function leaveRoom() {
    if (!room) return;
    try { await partyRequest({ action: "leave", code: room.code }); } catch { /* the room may already have expired */ }
    setRoom(null); setError("");
    router.replace(`/party/mode/${room.mode}`);
  }
  async function shareRoom() {
    if (!room) return;
    const url = new URL(`/party/room/${room.code}`, window.location.origin).toString();
    try {
      if (navigator.share) await navigator.share({ title: "Join our weekly Church Friendlies challenge", text: `Join our group challenge with code ${room.code}`, url });
      else { await navigator.clipboard.writeText(url); setShareNote("Invite link copied!"); setTimeout(() => setShareNote(""), 2400); }
    } catch (e) { if (!(e instanceof Error && e.name === "AbortError")) setShareNote("Room code: " + room.code); }
  }

  if (!loaded) return null;
  if (!profile) return <div className="mx-auto grid max-w-xl gap-4"><TopBar title="Party mode" /><section className="party-panel"><p>Set up your player profile before starting a party.</p><Link className="compact-button compact-primary mt-4 inline-flex" href="/">Go to setup</Link></section></div>;

  if (room) {
    const me = room.players.find(p => p.uid === myUid);
    const q = room.question;
    const remoteNow = clockNow - serverOffset;
    const seconds = q ? Math.max(0, Math.ceil((q.paused ? q.remaining : q.deadline - Math.max(remoteNow, q.startsAt)) / 1000)) : 0;
    const countIn = q ? Math.max(0, Math.ceil((q.startsAt - remoteNow) / 1000)) : 0;
    const lantern = room.players.filter(p => p.team === 0).reduce((sum, p) => sum + p.score, 0);
    const flame = room.players.filter(p => p.team === 1).reduce((sum, p) => sum + p.score, 0);
    return <main className="party-page party-online"><TopBar title="Party room" />
      <div className="party-online-head"><div><span className="party-kicker">{MODE_INFO[room.mode].name.toUpperCase()} · {LEVEL_INFO[room.level].name.toUpperCase()}</span><h1>{room.status === "lobby" ? "The crew is gathering" : room.status === "playing" ? "The game is on!" : "That’s a wrap!"}</h1></div>
        <div className="party-room-code"><small>ROOM CODE</small><b>{room.code}</b><button onClick={() => void shareRoom()} aria-label="Share party invite">↗</button></div></div>
      <div className="party-online-actions"><button className="party-outline-light" onClick={() => void shareRoom()}>Invite friends <span>↗</span></button>{shareNote && <span role="status">{shareNote}</span>}<button className="party-outline-light" onClick={() => void leaveRoom()}>Leave room</button></div>
      {error && <p role="alert" className="party-error">{error}</p>}
      {room.status === "lobby" && <section className="party-online-stage"><div className="party-online-stage-title"><span className="party-kicker">WEEKLY GROUP CHALLENGE · {room.players.length}/9 PLAYERS</span><h2>Waiting for the crew</h2><p>Use this same room link for your next weekly rivalry. The host starts when at least three players have joined.</p></div>
        <div className="party-online-player-grid">{room.players.map((player, index) => <div className={`party-online-player ${player.uid === room.hostUid ? "is-host" : ""}`} key={player.uid}><span>{EMOJIS[index % EMOJIS.length]}</span><b>{player.name}</b><small>{player.uid === room.hostUid ? "HOST" : room.mode === "team-rally" ? `TEAM ${player.team ? "FLAME" : "LANTERN"}` : "READY"}</small><span className={`party-connection-dot ${player.online ? "connected" : "offline"}`} title={player.online ? "Connected" : "Reconnecting"} />{room.host && player.uid !== room.hostUid && <button className="party-kick" onClick={() => void roomAction("kick", { uid: player.uid })}>Remove</button>}</div>)}
          {Array.from({ length: Math.max(0, Math.min(3, 9 - room.players.length)) }, (_, i) => <div className="party-online-player party-empty-seat" key={`empty-${i}`}><span>＋</span><b>Open seat</b><small>INVITE A FRIEND</small></div>)}</div>
        <div className="party-lobby-bottom"><p>{room.host ? "Your room is ready when you are." : "You’re in! Hang tight for the host to start."}</p>{room.host && <button className="party-start-button" disabled={remoteBusy || room.players.length < 3} onClick={() => void roomAction("start")}><span>{remoteBusy ? "Getting ready…" : room.players.length < 3 ? "Need 3 players" : "Start the game"}</span><b>→</b></button>}</div>
      </section>}
      {room.status === "lobby" && <WeeklyGroupStandings history={room.history} />}
      {room.status === "playing" && q && <section className="party-online-stage party-question-stage"><div className="party-online-scorebar"><div><span>QUESTION</span><b>{q.index + 1}<small> / {q.total}</small></b></div>{room.mode === "team-rally" ? <><div><span>🟣 LANTERN</span><b>{lantern}</b></div><div><span>🟡 FLAME</span><b>{flame}</b></div></> : <div><span>YOUR SCORE</span><b>{me?.score ?? 0}</b></div>}<div className={`party-online-clock ${seconds <= 4 && !q.revealed ? "is-urgent" : ""}`}><span>{q.revealed ? "REVEALED" : "TIME LEFT"}</span><b>{q.revealed ? "✓" : `${seconds}s`}</b></div></div>
        <div className="party-online-progress"><span style={{ width: `${(q.index / q.total) * 100}%` }} /></div>
        <div className="party-online-qhead"><span className="party-kicker">{q.paused ? "PAUSED BY THE HOST" : me?.answered ? "ANSWER LOCKED IN" : countIn > 0 ? `STARTING IN ${countIn}` : "EVERYONE ANSWERS"}</span><span>{room.answeredCount}/{room.players.length} answered</span></div>
        <QuizQuestionCard level={room.level}>{q.question}</QuizQuestionCard>
        <div className="party-online-options">{q.options.map((option, index) => {
          const picked = q.answer?.choice === option;
          const state = q.revealed && option === q.correctAnswer ? "correct" : q.revealed && picked ? "wrong" : "default";
          return <QuizOption key={option} index={index} state={state} disabled={q.paused || countIn > 0 || q.answered || q.revealed || remoteBusy || seconds === 0} onClick={() => void roomAction("answer", { choice: option })}>{option}</QuizOption>;
        })}</div>
        {q.revealed ? <div className="party-reveal-panel"><b>{q.answer ? q.answer.correct ? "That’s right!" : "Not this time" : "Time’s up!"}</b><span>Answer: {q.correctAnswer}</span><small>{q.reference}</small></div> : <p className="party-answer-hint">{q.answered ? "Answer locked — waiting for the rest of the crew." : "Choose your answer before the timer runs out."}</p>}
        <div className="party-remote-controls">{room.host && <><button className="party-outline-light" disabled={remoteBusy} onClick={() => void roomAction("pause")}>{q.paused ? "▶ Resume" : "Ⅱ Pause"}</button><button className="party-outline-light" disabled={remoteBusy} onClick={() => { if (window.confirm("End this party game now?")) void roomAction("end"); }}>End game</button><button className="party-start-button party-next-button" disabled={remoteBusy || !q.revealed || q.paused} onClick={() => void roomAction("next")}><span>{q.index + 1 === q.total ? "See final scores" : "Next question"}</span><b>→</b></button></>}
          {!room.host && q.paused && <span className="party-answer-hint">The host paused the timer. Hang tight!</span>}
        </div>
      </section>}
      {room.status === "results" && <section className="party-results party-remote-results"><div className="party-results-sparkle" aria-hidden>✦ ✧ ✦ ✧ ✦</div><span className="party-kicker">PARTY ROUND {room.roundNumber} · FINAL SCORES · {MODE_INFO[room.mode].name.toUpperCase()}</span><h1>{room.mode === "team-rally" ? lantern === flame ? "A team tie!" : lantern > flame ? "Team Lantern wins!" : "Team Flame wins!" : `${[...room.players].sort((a, b) => b.score - a.score)[0]?.name ?? "The crew"} takes the crown!`}</h1>
        {room.mode === "team-rally" && <div className="party-team-results"><div><span>🟣</span><small>TEAM LANTERN</small><b>{lantern}</b></div><div><span>🟡</span><small>TEAM FLAME</small><b>{flame}</b></div></div>}
        <div className="party-leaderboard">{[...room.players].sort((a, b) => b.score - a.score).map((player, index) => <div key={player.uid} className={`party-result-row ${index === 0 ? "party-winner" : ""}`}><span className="party-place">{index === 0 ? "👑" : `${index + 1}.`}</span><span className="party-result-name">{player.name}<small>{player.correct}/5 correct{room.mode === "team-rally" ? ` · Team ${player.team ? "Flame" : "Lantern"}` : ""}</small></span><b>{player.score}<small>PTS</small></b></div>)}</div>
        <WeeklyGroupStandings history={room.history} />
        <div className="party-result-actions">{room.host && <button className="party-start-button" disabled={remoteBusy} onClick={() => void roomAction("replay")}><span>Play again</span><b>↻</b></button>}<button className="party-outline-light" onClick={() => void leaveRoom()}>Leave room</button></div></section>}
    </main>;
  }

  if (phase === "playing" && activeGuest) return <main className="party-page party-game"><GameMenuLink playing />
    <div className="party-turn-banner"><span className="party-avatar">{EMOJIS[guests.findIndex(g => g.id === activeGuest.id) % EMOJIS.length]}</span>
      <div><span className="party-kicker">{MODE_INFO[mode].name} · PLAYER {active + 1} OF {ordered.length}</span><h1>{activeGuest.name}, you’re up!</h1></div>
      <button className="party-quit" onClick={() => setPhase("setup")}>Exit</button></div>
    {mode === "team-rally" && <div className="party-live-teams"><span>🟣 Team Lantern <b>{teamScore(0)}</b></span><span>🟡 Team Flame <b>{teamScore(1)}</b></span></div>}
    <QuizRunner key={roundKey} level={level} profile={profile} onFinish={finishTurn} />
  </main>;

  return <main className="party-page">
    <TopBar title="Party mode" />
    <AnimatePresence mode="wait" initial={false}>
      {phase === "setup" ? <motion.div key="setup" className="party-stack" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
        <section className="party-hero">
          <div className="party-hero-copy"><div className="party-kicker"><span className="party-live-dot" /> FRIENDS MAKE THE BEST RIVALS</div>
            <h1>Gather round.<br /><em>Let’s play.</em></h1>
          <p>Bring your people together for a lively Bible quiz night. Pass one screen around in person, or share it on a call and let the crew shout their answers.</p>
            <div className="party-proof"><span>👥 3–9 players</span><span>📱 One shared screen or device each</span><span>🌐 Live room codes</span></div>
          </div>
          <div className="party-hero-art" aria-hidden="true"><div className="party-sunburst" /><span className="party-art-crown">👑</span><span className="party-art-book">📖</span><span className="party-art-star star-one">✦</span><span className="party-art-star star-two">✦</span><div className="party-art-ribbon">FAITH · FRIENDS · FUN</div></div>
        </section>

        <div className="party-style-switch" role="group" aria-label="How do you want to play?"><button className={playStyle === "shared" ? "selected" : ""} onClick={() => setPlayStyle("shared")}>📱 Same device <small>Pass and play</small></button><button className={playStyle === "online" ? "selected" : ""} onClick={() => setPlayStyle("online")}>🌐 Online room <small>Everyone on their own device</small></button></div>

        <section className="party-section"><div className="party-section-heading"><div><span className="party-kicker">CHOOSE YOUR VIBE</span><h2>Pick a party game</h2></div><span className="party-count-pill">{Object.keys(MODE_INFO).length} MODES</span></div>
          <div className="party-mode-grid">{(Object.keys(MODE_INFO) as Mode[]).map((key, i) => { const item = MODE_INFO[key]; return <Link key={key} href={`/party/mode/${key}`} aria-current={mode === key ? "page" : undefined} className={`party-mode-card party-${item.color} ${mode === key ? "is-selected" : ""}`}>
            <span className="party-mode-number">0{i + 1}</span><span className="party-mode-icon">{item.icon}</span><span className="party-mode-tag">{item.tag}</span><strong>{item.name}</strong><span className="party-mode-description">{item.description}</span><span className="party-mode-check">{mode === key ? "✓ Ready to play" : "Select this game"}</span>
          </Link>; })}</div>
        </section>

        {playStyle === "shared" ? <section className="party-section party-roster-section"><div className="party-section-heading"><div><span className="party-kicker">MAKE IT A CREW</span><h2>Your players <span className="party-roster-count">{guests.length + 1}/9</span></h2></div><span className="party-host-pill">YOU’RE HOST ✨</span></div>
          <p className="party-subcopy">Add the friends around you or on your call. In person, pass the host device; online, share the screen and let each player call out an answer.</p>
          <div className="party-roster"><div className="party-player-chip party-host-chip"><span className="party-avatar">🌟</span><span><b>{profile.displayName || "Host"}</b><small>HOST · PLAYER 1{mode === "team-rally" ? " · TEAM LANTERN" : ""}</small></span><span className="party-host-star">✦</span></div>
            {guests.map((guest, i) => <motion.div layout key={guest.id} className="party-player-chip"><span className="party-avatar">{EMOJIS[(i + 1) % EMOJIS.length]}</span><span><b>{guest.name}</b><small>PLAYER {i + 2}{mode === "team-rally" ? ` · TEAM ${(i + 1) % 2 ? "FLAME" : "LANTERN"}` : ""}</small></span><button className="party-remove-player" aria-label={`Remove ${guest.name}`} onClick={() => saveGuests(guests.filter(g => g.id !== guest.id))}>×</button></motion.div>)}
            {guests.length < 8 && <form className="party-add-player" onSubmit={e => { e.preventDefault(); addGuest(); }}><span>＋</span><input aria-label="Friend's name" placeholder="Add a friend’s name" value={draft} maxLength={24} onChange={e => setDraft(e.target.value)} /><button disabled={!draft.trim()}>Add player</button></form>}
          </div>
          {guests.length < 2 && <p className="party-hint">Add at least two friends to get the party started.</p>}
        </section> : <section className="party-section party-roster-section"><div className="party-section-heading"><div><span className="party-kicker">YOUR ONLINE ROOM</span><h2>Play from anywhere</h2></div><span className="party-host-pill">ROOM CODE INVITE</span></div>
          <p className="party-subcopy">Create a room and share its link, or join a friend with their six-character code. Each person answers on their own device.</p>
          <div className="party-online-setup"><label className="party-name-field"><span>YOUR NAME</span><input value={playerName || profile.displayName || ""} maxLength={24} onChange={e => setPlayerName(e.target.value)} placeholder="Name shown in the room" /></label>
            <form className="party-join-form" onSubmit={e => { e.preventDefault(); void joinOnlineRoom(); }}><label><span>JOIN CODE</span><input value={roomCode} maxLength={6} onChange={e => setRoomCode(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, ""))} placeholder="6 characters" /></label><button className="party-outline-button" disabled={remoteBusy || roomCode.length !== 6 || !(playerName || profile.displayName || "").trim()}>{remoteBusy ? "Joining…" : "Join room"}</button></form>
          </div>
        </section>}

        <section className="party-launch-row"><div className="party-difficulty"><label htmlFor="party-level">QUESTION LEVEL</label><select id="party-level" value={level} onChange={e => setLevel(e.target.value as Difficulty)}>{(["easy", "medium", "apologist", "hard", "expert"] as Difficulty[]).map(d => <option key={d} value={d} disabled={playerLevel < DIFFICULTY_UNLOCK[d]}>{LEVEL_INFO[d].name}{playerLevel < DIFFICULTY_UNLOCK[d] ? ` · Unlocks at level ${DIFFICULTY_UNLOCK[d]}` : ""}</option>)}</select></div>
          {playStyle === "shared" ? <button className="party-start-button" disabled={guests.length < 2} onClick={startParty}><span>Let’s play</span><b aria-hidden>↗</b></button>
            : <button className="party-start-button" disabled={remoteBusy || !(playerName || profile.displayName || "").trim()} onClick={() => void createOnlineRoom()}><span>{remoteBusy ? "Creating room…" : "Create online room"}</span><b aria-hidden>↗</b></button>}
        </section>{error && <p role="alert" className="party-error">{error}</p>}
      </motion.div> : phase === "ready" && activeGuest ? <motion.section key="ready" className="party-ready-card" initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
        <button className="party-back" onClick={() => setPhase("setup")}>← Party setup</button><div className="party-ready-confetti" aria-hidden>✦　✧　✦</div>
        <span className="party-kicker">{MODE_INFO[mode].name.toUpperCase()} · TURN {active + 1} OF {ordered.length}</span><div className="party-ready-avatar">{EMOJIS[guests.findIndex(g => g.id === activeGuest.id) % EMOJIS.length]}</div>
        <h1>Pass it to <em>{activeGuest.name}</em></h1><p>Everyone else, look away or mute up. Let’s keep this round fair!</p>
        {mode === "team-rally" && <div className={`party-team-banner ${active % 2 ? "flame" : "lantern"}`}>{active % 2 ? "🟡 Team Flame" : "🟣 Team Lantern"} is up · {teamScore(active % 2)} points so far</div>}
        {mode === "crown" && turns.length > 0 && <div className="party-team-banner crown">👑 Current crown: {top?.guest.name} · {top?.score} points</div>}
        {turns.length > 0 && <div className="party-mini-score" aria-label="Scores so far"><span>SCORES SO FAR</span>{[...turns].sort((a, b) => b.score - a.score).map((turn, i) => <div key={turn.guest.id}><b>{i === 0 ? "👑" : `${i + 1}.`}</b><span>{turn.guest.name}</span><strong>{turn.score}</strong></div>)}</div>}
        <button className="party-start-button party-ready-start" onClick={beginTurn}><span>Start {activeGuest.name}’s round</span><b>→</b></button>
        <button className="party-small-link" onClick={() => setPhase("setup")}>Change players or game</button>
      </motion.section> : <motion.section key="results" className="party-results" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <div className="party-results-sparkle" aria-hidden>✦ ✧ ✦ ✧ ✦</div><span className="party-kicker">THAT’S A WRAP</span><h1>{mode === "team-rally" ? "The crew showed up!" : `${top?.guest.name ?? "Your crew"} takes the crown!`}</h1><p className="party-result-sub">Five questions. Big faith. Even bigger bragging rights.</p>
        {mode === "team-rally" ? <div className="party-team-results"><div><span>🟣</span><small>TEAM LANTERN</small><b>{teamScore(0)}</b></div><div><span>🟡</span><small>TEAM FLAME</small><b>{teamScore(1)}</b></div></div> : <div className="party-leaderboard">{[...turns].sort((a, b) => b.score - a.score).map((turn, i) => <motion.div key={turn.guest.id} className={`party-result-row ${i === 0 ? "party-winner" : ""}`} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .07 }}><span className="party-place">{i === 0 ? "👑" : `0${i + 1}`}</span><span className="party-result-name">{turn.guest.name}<small>{turn.correct}/5 correct</small></span><b>{turn.score}<small>PTS</small></b></motion.div>)}</div>}
        {mode === "team-rally" && <div className="party-leaderboard party-team-players">{turns.map(t => <div className="party-result-row" key={t.guest.id}><span className="party-place">{EMOJIS[guests.findIndex(g => g.id === t.guest.id) % EMOJIS.length]}</span><span className="party-result-name">{t.guest.name}<small>{t.correct}/5 correct</small></span><b>{t.score}<small>PTS</small></b></div>)}</div>}
        <div className="party-result-actions"><button className="party-start-button" onClick={replay}><span>Run it back</span><b>↻</b></button><button className="party-outline-button" onClick={() => setPhase("setup")}>New party setup</button></div>
      </motion.section>}
    </AnimatePresence>
  </main>;
}

function WeeklyGroupStandings({ history }: { history: PartyHistory[] }) {
  const now = new Date();
  const weekStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
  const standings = new Map<string, { uid: string; name: string; score: number; correct: number; rounds: number }>();
  for (const round of history) {
    if (round.playedAt < weekStart.getTime()) continue;
    for (const player of round.players) {
      const row = standings.get(player.uid) ?? { uid: player.uid, name: player.name, score: 0, correct: 0, rounds: 0 };
      row.name = player.name; row.score += player.score; row.correct += player.correct; row.rounds++;
      standings.set(player.uid, row);
    }
  }
  const rows = [...standings.values()].sort((a, b) => b.score - a.score || b.correct - a.correct || a.name.localeCompare(b.name));
  return <section className="party-online-stage mt-4">
    <div className="party-online-stage-title"><span className="party-kicker">RESETS EACH MONDAY · UTC</span><h2>This week’s group standings</h2>
      <p>Every replay adds to this week’s points. Share the same room link to bring your crew back.</p></div>
    {rows.length ? <div className="party-leaderboard">{rows.slice(0, 9).map((player, index) => <div key={player.uid} className={`party-result-row ${index === 0 ? "party-winner" : ""}`}>
      <span className="party-place">{index === 0 ? "👑" : `${index + 1}.`}</span>
      <span className="party-result-name">{player.name}<small>{player.rounds} round{player.rounds === 1 ? "" : "s"} · {player.correct} correct</small></span>
      <b>{player.score}<small>PTS</small></b>
    </div>)}</div> : <p className="party-answer-hint">No scores yet this week. Start a round to claim the first spot.</p>}
  </section>;
}
