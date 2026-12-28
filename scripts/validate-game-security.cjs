const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const crypto = require("node:crypto");
function load(path, deps = {}) {
  const js = ts.transpile(fs.readFileSync(path, "utf8"), { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 });
  const exports = {};
  new Function("exports", "require", js)(exports, name => {
    if (name in deps) return deps[name];
    if (name === "node:crypto") return crypto;
    throw Error("Unexpected import " + name);
  });
  return exports;
}
process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "test-project";
const docs = new Map();
let version = 0, now = 1800000000000;
const realNow = Date.now;
Date.now = () => now;
const pathOf = name => name.split("/documents/")[1];
async function firestore(path, init = {}) {
  if (path === ":runAggregationQuery") {
    const collection = JSON.parse(init.body).structuredAggregationQuery.structuredQuery.from[0].collectionId;
    const total = [...docs.keys()].filter(key => key.startsWith(collection + "/")).length;
    return [{ result: { aggregateFields: { total: { integerValue: String(total) } } } }];
  }
  if (/^\/(playerIdentity|referralAdminAudit)\?/.test(path)) {
    const [collection, query] = path.slice(1).split("?");
    const params = new URLSearchParams(query);
    const all = [...docs.entries()].filter(([key]) => key.startsWith(collection + "/")).map(([, doc]) => doc);
    const offset = Number(params.get("pageToken") || 0), size = Number(params.get("pageSize") || 50);
    return { documents: structuredClone(all.slice(offset, offset + size)), nextPageToken: offset + size < all.length ? String(offset + size) : "" };
  }
  if (path !== ":commit") {
    const doc = docs.get(path.slice(1));
    if (!doc) throw Error("Firestore returned HTTP 404.");
    return structuredClone(doc);
  }
  const { writes } = JSON.parse(init.body);
  for (const w of writes) {
    const p = pathOf(w.update.name), old = docs.get(p), pre = w.currentDocument;
    if ((pre?.exists === false && old) || (pre?.updateTime && old?.updateTime !== pre.updateTime)) throw Error("Conflict");
  }
  for (const w of writes) {
    const p = pathOf(w.update.name), old = docs.get(p);
    const fields = w.updateMask ? { ...old?.fields, ...w.update.fields } : { ...w.update.fields };
    for (const t of w.updateTransforms ?? []) {
      if (t.setToServerValue) fields[t.fieldPath] = { timestampValue: new Date(now).toISOString() };
      if (t.increment) fields[t.fieldPath] = { integerValue: String(Number(fields[t.fieldPath]?.integerValue ?? 0) + Number(t.increment.integerValue)) };
    }
    docs.set(p, { name: w.update.name, fields, updateTime: String(++version) });
  }
  return {};
}
const shared = load("src/lib/questions.ts");
const bank = shared.LEVELS.flatMap(difficulty =>
  Array.from({ length: 12 }, (_, i) => ({
    id: difficulty + i, difficulty, question: "Question " + i, options: ["right", "a", "b", "c"], reference: "Ref " + i, source: "built-in",
  })));
const selector = load("src/lib/question-bank.ts", { "./questions": shared });
const xpRules = load("src/lib/player-xp.ts");
const retention = load("src/lib/learning-retention.ts");
const weekly = load("src/lib/weekly-quests.ts");
const seasons = load("src/lib/weekly-season.ts");
assert.equal(seasons.weekId(Date.parse("2026-12-22T12:00:00Z")), "2026-12-20");
assert.equal(seasons.weekId(Date.parse("2026-12-26T23:59:59Z")), "2026-12-20");
assert.equal(seasons.weekId(Date.parse("2026-12-27T00:00:00Z")), "2026-12-27");
assert.equal(seasons.validWeek("2026-12-22"), false);
assert.equal(seasons.sharedMissAdjustment(true, [{ correct: false }, { correct: true }, { correct: false }],
  [{ correct: false }, { correct: false }, { correct: true }], 2), -2);
assert.equal(seasons.sharedMissAdjustment(false, [{ correct: false }], [{ correct: false }], 2), 0);
const monday = Date.parse("2026-12-21T12:00:00Z");
let goals = retention.emptyRetention();
for (let i = 0; i < 7; i++) goals = retention.recordLearning(goals, monday + i * 86400000, 5);
assert.equal(goals.streak, 7);
assert.equal(goals.shields, 1);
goals = retention.recordLearning(goals, monday + 8 * 86400000, 2);
assert.equal(goals.streak, 8);
assert.equal(goals.shields, 0);
assert.equal(goals.days.length, 1);
assert.equal(retention.currentRetention(goals, monday + 10 * 86400000).streak, 0);
assert.equal(retention.recordLearning(goals, monday + 8 * 86400000, 0).rounds, 1);
assert.equal(weekly.WEEKLY_PLAN.length, 10);
for (const [i, plan] of weekly.WEEKLY_PLAN.entries()) {
  const week = new Date(monday + i * 604800000).toISOString().slice(0, 10);
  const quests = weekly.weeklyPlan(week).quests;
  assert.equal(quests.length, 10);
  assert.equal(new Set(quests.map(q => q.metric)).size, 10);
  assert.equal(weekly.weeklyPlan(week).name, plan.name);
}
const learningRound = { mode: "solo", daily: true, won: false,
  answers: ["easy", "medium", "apologist", "hard", "expert"].map(difficulty => ({ correct: true, question: { difficulty } })) };
let weeklyProgress = retention.recordLearning(retention.emptyRetention(), monday, 5, learningRound);
assert.equal(weekly.weeklyValue(weeklyProgress.weeklyLog, "allLevelsDays"), 1);
assert.equal(weekly.weeklyValue(weeklyProgress.weeklyLog, "advancedPerfectDays"), 1);
assert.equal(weekly.weeklyValue(weeklyProgress.weeklyLog, "soloDays"), 0);
weeklyProgress = retention.currentRetention(weeklyProgress, monday + 604800000);
assert.equal(weekly.weeklyValue(weeklyProgress.weeklyLog, "days"), 0);
assert.equal(xpRules.xpProgress(0).level, 1);
assert.equal(xpRules.xpProgress(99).level, 1);
assert.equal(xpRules.xpProgress(100).level, 2);
assert.equal(xpRules.xpProgress(209).level, 2);
assert.equal(xpRules.xpProgress(210).level, 3);
assert.equal(xpRules.xpForLevel(100), 58410);
assert.equal(xpRules.xpProgress(58409).level, 99);
assert.equal(xpRules.xpProgress(58410).level, 100);
assert.equal(xpRules.xpProgress(999999).level, 100);
assert.equal(xpRules.xpProgress(999999).fraction, 1);
assert.equal(xpRules.roundXp(1, 5, true), 110);
const game = load("src/lib/game-security.ts", { "./admin-firestore": { firestore }, "./question-store": { gameQuestions: async () => bank, managedQuestions: async () => bank },
  "./duel-history": load("src/lib/duel-history.ts"),
  "./weekly-season": seasons,
  "./learning-retention": load("src/lib/learning-retention.ts"),
  "./question-bank": selector, "./questions": shared, "./battle-timing": load("src/lib/battle-timing.ts"),
  "./gamer-id": load("src/lib/gamer-id.ts"),
  "./player-xp": xpRules, "./question-review-state": load("src/lib/question-review-state.ts"),
  "./game-unlocks": load("src/lib/game-unlocks.ts", { "./player-xp": xpRules }) });
async function main() {
  const profile = { denomKey: "church", denomName: "Church", denomAbbr: "CH", country: "Ghana" };
  const first = await game.startRound("alice", "easy", undefined, profile);
  assert.equal(first.question.reference, undefined);
  assert.equal(first.answers.length, 0);
  await assert.rejects(() => game.startRound("alice", "easy", undefined, profile), /wait/);
  await assert.rejects(() => game.answerRound("mallory", first.roundId, 0, "right"), /unavailable/);
  await assert.rejects(() => game.answerRound("alice", first.roundId, 0, "invalid"), /Invalid choice/);
  let view = await game.answerRound("alice", first.roundId, 0, "right");
  assert.equal(view.score, 1);
  assert.equal(view.question, null);
  const retry = await game.answerRound("alice", first.roundId, 0, "a");
  assert.equal(retry.score, 1);
  assert.equal(retry.result.chosen, "right");
  await assert.rejects(() => game.answerRound("alice", first.roundId, 1, "right"), /not started/);
  for (let i = 1; i < 5; i++) {
    assert.equal(view.awaitingNext, true);
    view = await game.resumeRound("alice", first.roundId);
    now = view.starts + 1;
    view = await game.answerRound("alice", first.roundId, i, i === 4 ? "right" : "a");
  }
  assert.equal(view.score, 2);
  assert.equal(view.finished, true);
  const saved = await game.finishRound("alice", first.roundId);
  assert.deepEqual(await game.finishRound("alice", first.roundId), { ...saved, awarded: false });
  assert.equal(docs.get("playerXp/alice").fields.xp.integerValue, "40");
  assert.equal(docs.get("denominations/church").fields.rankingPoints.integerValue, "2");
  await assert.rejects(() => game.finishRound("mallory", first.roundId), /unavailable/);
  now += 4000;
  // Daily challenges share a set and reuse the same account's scored round.
  await assert.rejects(() => game.startRound("daily-a", "medium", undefined, profile, true), /Invalid daily/);
  const dailyA = await game.startRound("daily-a", "easy", undefined, profile, true);
  const dailyB = await game.startRound("daily-b", "easy", undefined, profile, true);
  assert.equal(dailyA.question.id, dailyB.question.id);
  assert.equal((await game.startRound("daily-a", "easy", undefined, profile, true)).roundId, dailyA.roundId);
  let dailyView = dailyA;
  const dailyLevels = [];
  for (let i = 0; i < 5; i++) {
    if (i) dailyView = await game.resumeRound("daily-a", dailyA.roundId);
    dailyLevels.push(dailyView.question.difficulty);
    dailyView = await game.answerRound("daily-a", dailyA.roundId, i, "right");
  }
  assert.deepEqual(dailyLevels.sort(), [...shared.LEVELS].sort());
  assert.equal(dailyView.score, 15);
  assert.equal(dailyView.finished, true);
  const dailySaved = await game.finishRound("daily-a", dailyA.roundId);
  assert.equal(dailySaved.xp, 160);
  assert.equal(docs.get("playerXp/daily-a").fields.xp.integerValue, "160");
  assert.deepEqual(await game.finishRound("daily-a", dailyA.roundId), { ...dailySaved, awarded: false });
  assert.equal((await game.startRound("daily-a", "easy", undefined, profile, true)).finished, true);
  now += 4000;
  await assert.rejects(() => game.startRound("locked", "hard", undefined, profile), /level 3/);
  const inviter = await game.getPlayerIdentity("inviter");
  const newPlayer = await game.getPlayerIdentity("new-player");
  await assert.rejects(() => game.claimReferral("inviter", inviter.gamerId, now), /own gamer ID/);
  await assert.rejects(() => game.claimReferral("new-player", inviter.gamerId, now - 86400001), /new accounts/);
  await game.claimReferral("new-player", inviter.gamerId, now);
  await assert.rejects(() => game.claimReferral("new-player", newPlayer.gamerId, now), /own gamer ID/);
  let referred = await game.startRound("new-player", "easy", undefined, profile);
  const referredId = referred.roundId;
  for (let i = 0; i < 5; i++) {
    if (i) referred = await game.resumeRound("new-player", referredId);
    referred = await game.answerRound("new-player", referredId, i, "right");
  }
  await game.finishRound("new-player", referredId);
  await game.finishRound("new-player", referredId);
  assert.equal(docs.get("playerXp/inviter").fields.xp.integerValue, "100");
  assert.equal(docs.get("playerXp/inviter").fields.referrals.integerValue, "1");
  assert.equal((await game.getPlayerIdentity("new-player")).referralState, "rewarded");
  assert.match(inviter.gamerId, /^[A-Z]{3,5}-[A-Z]{3,5}-\d{3}$/);
  await game.adminReferralAction("reverse", "new-player", "Duplicate account");
  assert.equal(docs.get("playerXp/inviter").fields.xp.integerValue, "0");
  assert.equal((await game.getPlayerIdentity("new-player")).referralState, "reversed");
  await assert.rejects(() => game.adminReferralAction("reverse", "new-player", "Repeat"), /cannot be reversed/);
  await game.adminReferralAction("suspend", "inviter", "Review");
  await assert.rejects(() => game.claimReferral("another", inviter.gamerId, now), /unavailable/);
  await game.adminReferralAction("restore", "inviter", "Reviewed");
  await game.adminReferralAction("settings", "global", "Pause", { enabled: false, xp: 250 });
  await assert.rejects(() => game.claimReferral("another", inviter.gamerId, now), /paused/);
  await game.adminReferralAction("settings", "global", "Resume", { enabled: true, xp: 250 });
  await game.claimReferral("another", inviter.gamerId, now);
  await game.adminReferralAction("approve", "another", "Verified manually");
  assert.equal(docs.get("playerXp/inviter").fields.xp.integerValue, "250");
  assert.equal(docs.get("playerXp/inviter").fields.referrals.integerValue, "1");
  assert.ok([...docs.keys()].some(k => k.startsWith("referralAdminAudit/")));
  await game.claimReferral("rejected", inviter.gamerId, now);
  await game.adminReferralAction("reject", "rejected", "Invalid link");
  assert.equal((await game.getPlayerIdentity("rejected")).referralState, "rejected");
  const seed = (path, fields) => docs.set(path, { name: "projects/test-project/databases/(default)/documents/" + path, fields, updateTime: String(++version) });
  seed("playerIdentity/legacy", { state: { stringValue: JSON.stringify({ gamerId: "ABCDEF123456" }) } });
  seed("gamerIds/ABCDEF123456", { state: { stringValue: JSON.stringify({ uid: "legacy" }) } });
  seed("players/legacy", { displayName: { stringValue: "Ada" }, denomAbbr: { stringValue: "Methodist" } });
  const migrated = await game.getPlayerIdentity("legacy");
  assert.match(migrated.gamerId, /^[A-Z]{3,5}-[A-Z]{3,5}-\d{3}$/);
  assert.equal(migrated.simplified, true);
  assert.equal((await game.getPlayerIdentity("legacy")).gamerId, migrated.gamerId);
  await game.acknowledgeProfileId("legacy");
  assert.equal((await game.getPlayerIdentity("legacy")).simplified, false);
  const recovery = await game.createRecoveryKey("legacy");
  assert.match(recovery.key, /^[A-Za-z0-9_-]{43}$/);
  assert.equal((await game.createRecoveryKey("legacy")).key, null);
  assert.ok(!JSON.stringify(docs.get("profileRecovery/legacy")).includes(recovery.key));
  await assert.rejects(() => game.resumeProfile(migrated.gamerId, "A".repeat(43)), /incorrect/);
  const keys = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({
    project_id: "test-project", client_email: "test@example.com",
    private_key: keys.privateKey.export({ type: "pkcs8", format: "pem" }),
  });
  const resumed = await game.resumeProfile(migrated.gamerId, recovery.key);
  assert.ok((await game.resumeProfile("ABCDEF123456", recovery.key)).token);
  const [header, payload, signature] = resumed.token.split(".");
  assert.equal(JSON.parse(Buffer.from(payload, "base64url")).uid, "legacy");
  assert.ok(crypto.verify("RSA-SHA256", Buffer.from(header + "." + payload), keys.publicKey, Buffer.from(signature, "base64url")));
  await game.createRecoveryKey("legacy", true);
  await assert.rejects(() => game.resumeProfile(migrated.gamerId, recovery.key), /incorrect/);
  await game.claimReferral("legacy-friend", "ABCDEF123456", now);
  const report = await game.adminReferralReport("", "", migrated.gamerId);
  assert.ok(report.rows.some(r => r.uid === "legacy"));
  assert.ok(report.rows.some(r => r.uid === "legacy-friend"));
  assert.equal(report.settings.xp, 250);
  assert.equal(report.identityTotal, [...docs.keys()].filter(k => k.startsWith("playerIdentity/")).length);
  assert.ok([...docs.keys()].some(k => k.startsWith("adminGameEvents/") && k.endsWith("-started")));
  now += 4000;
  const matchId = "abcdefghijklmnopqrst";
  docs.set("matches/" + matchId, { fields: { info: { mapValue: { fields: Object.fromEntries(["bob", "carol"].map(uid =>
    [uid, { mapValue: { fields: { denomKey: { stringValue: uid === "bob" ? profile.denomKey : "other" } } } }])) } },
    players: { arrayValue: { values: ["bob", "carol"].map(stringValue => ({ stringValue })) } },
    level: { stringValue: "easy" }, createdAt: { timestampValue: new Date(now).toISOString() } }, updateTime: "match" });
  const bob = await game.startRound("bob", "easy", matchId, profile);
  const carol = await game.startRound("carol", "easy", matchId, { ...profile, denomKey: "other" });
  await assert.rejects(() => game.battleRematch("mallory", matchId, "status"), /unavailable/);
  assert.equal((await game.battleRematch("bob", matchId, "status")).available, false);
  await assert.rejects(() => game.battleRematch("bob", matchId, "accept"), /no longer available/);
  assert.equal(bob.question, null);
  await assert.rejects(() => game.startRound("mallory", "easy", matchId, profile), /unavailable/);
  await assert.rejects(() => game.answerRound("bob", bob.roundId, 0, "right"), /not started/);
  now = bob.starts + 1;
  assert.equal((await game.resumeRound("bob", bob.roundId)).question.id, (await game.resumeRound("carol", carol.roundId)).question.id);
  let bv, cv;
  for (let i = 0; i < 5; i++) {
    bv = await game.answerRound("bob", bob.roundId, i, "right");
    if (i === 0) await assert.rejects(() => game.finishRound("bob", bob.roundId), /incomplete/);
    cv = await game.answerRound("carol", carol.roundId, i, "a");
    if (i === 0) {
      const synced = await game.resumeRound("bob", bob.roundId);
      assert.equal(synced.opponentAnswer.choice, "a");
      assert.ok(synced.starts < bv.starts, "Both answers advance the next slot early.");
      bv = synced;
      await game.resumeRound("carol", carol.roundId);
    }
    now = bv.starts + 1;
  }
  assert.equal(bv.score, 5);
  assert.equal(cv.score, 0);
  await game.finishRound("bob", bob.roundId);
  assert.equal(docs.get("activities/" + bob.roundId).fields.won.booleanValue, true);
  await game.finishRound("carol", carol.roundId);
  assert.equal((await game.battleRematch("bob", matchId, "status")).available, true);
  assert.equal((await game.battleRematch("bob", matchId, "accept")).matchId, null);
  assert.equal((await game.battleRematch("bob", matchId, "accept")).accepted.length, 1);
  const rematch = await game.battleRematch("carol", matchId, "accept");
  assert.ok(rematch.matchId && rematch.matchId !== matchId);
  assert.equal((await game.battleRematch("bob", matchId, "status")).matchId, rematch.matchId);
  const nextBob = await game.startRound("bob", "easy", rematch.matchId, profile);
  const nextCarol = await game.startRound("carol", "easy", rematch.matchId, { ...profile, denomKey: "other" });
  assert.equal(nextBob.starts, nextCarol.starts);
  assert.ok(nextBob.starts > now);
  const originalSet = JSON.parse(docs.get("battleQuestionSets/" + matchId).fields.state.stringValue);
  const nextSet = JSON.parse(docs.get("battleQuestionSets/" + rematch.matchId).fields.state.stringValue);
  assert.ok(nextSet.every(q => !originalSet.some(old => old.id === q.id)));
  now = nextBob.starts + 1;
  let nextView = nextBob;
  for (let i = 0; i < 5; i++) {
    nextView = await game.answerRound("bob", nextBob.roundId, i, "right");
    await game.answerRound("carol", nextCarol.roundId, i, "a");
    if (i < 4) now = nextView.starts + 1;
  }
  assert.equal((await game.battleRematch("bob", rematch.matchId, "accept")).matchId, null);
  assert.equal((await game.battleRematch("carol", rematch.matchId, "decline")).declined, true);
  assert.equal((await game.battleRematch("bob", rematch.matchId, "accept")).matchId, null);
  now += 600_001;
  assert.equal((await game.battleRematch("bob", rematch.matchId, "status")).available, false);
  // Private duels require both players' consent, preserve church totals and
  // record each player's history once, including same-church friends.
  const friendlyId = "friendly123456789012";
  const friends = ["friend-a", "friend-b"];
  docs.set("matches/" + friendlyId, { fields: {
    kind: { stringValue: "friendly" },
    players: { arrayValue: { values: friends.map(stringValue => ({ stringValue })) } },
    info: { mapValue: { fields: Object.fromEntries(friends.map(uid => [uid, { mapValue: { fields: {
      denomKey: { stringValue: profile.denomKey }, displayName: { stringValue: uid },
    } } }])) } },
    level: { stringValue: "easy" }, createdAt: { timestampValue: new Date(now).toISOString() },
  }, updateTime: "friendly-match" });
  await assert.rejects(() => game.startRound(friends[0], "easy", friendlyId, profile), /confirm/);
  assert.equal((await game.battleConsent(friends[0], friendlyId, "accept")).startsAt, null);
  const agreed = await game.battleConsent(friends[1], friendlyId, "accept");
  assert.ok(agreed.startsAt);
  const fa = await game.startRound(friends[0], "easy", friendlyId, profile);
  const fb = await game.startRound(friends[1], "easy", friendlyId, profile);
  now = fa.starts + 1;
  let fv = fa;
  for (let i = 0; i < 5; i++) {
    fv = await game.answerRound(friends[0], fa.roundId, i, "right");
    await game.answerRound(friends[1], fb.roundId, i, "a");
    if (i < 4) now = fv.starts + 1;
  }
  const churchBefore = structuredClone(docs.get("denominations/church"));
  await game.finishRound(friends[0], fa.roundId);
  await game.finishRound(friends[1], fb.roundId);
  await game.finishRound(friends[0], fa.roundId);
  assert.deepEqual(docs.get("denominations/church"), churchBefore);
  const history = await game.friendlyHistory(friends[0]);
  assert.equal(history.played, 1);
  assert.equal(history.wins, 1);
  assert.equal(history.perfects, 1);
  assert.equal(history.recent[0].opponent, friends[1]);
  await assert.rejects(() => game.friendlyReview("mallory", friendlyId), /unavailable/);
  const sharedReview = await game.friendlyReview(friends[0], friendlyId);
  assert.equal(sharedReview.length, 5);
  assert.equal(sharedReview[0].yourCorrect, true);
  assert.equal(sharedReview[0].friendCorrect, false);
  await game.battleRematch(friends[0], friendlyId, "accept");
  const friendlyRematch = await game.battleRematch(friends[1], friendlyId, "accept");
  assert.equal(docs.get("matches/" + friendlyRematch.matchId).fields.kind.stringValue, "friendly");
  // Exercise complete rounds at every difficulty in both modes, including timeouts.
  for (const level of shared.LEVELS) {
    for (const mode of ["solo", "battle", "challenge"]) {
      now += 10_000;
      const uid = mode + level;
      const opponent = uid + "other";
      if (level === "apologist" || level === "hard" || level === "expert") {
        for (const player of [uid, opponent]) docs.set("playerXp/" + player, {
          fields: { xp: { integerValue: "500" }, games: { integerValue: "5" } }, updateTime: String(++version),
        });
      }
      const otherProfile = { ...profile, denomKey: "other", denomName: "Other", denomAbbr: "OT" };
      const id = crypto.randomBytes(10).toString("hex");
      if (mode !== "solo") docs.set("matches/" + id, {
        fields: {
          players: { arrayValue: { values: [uid, opponent].map(stringValue => ({ stringValue })) } },
          info: { mapValue: { fields: Object.fromEntries([uid, opponent].map(p =>
            [p, { mapValue: { fields: { denomKey: { stringValue: p === uid ? profile.denomKey : otherProfile.denomKey } } } }])) } },
          level: { stringValue: level }, createdAt: { timestampValue: new Date(now).toISOString() },
        }, updateTime: "match",
      });
      let round = await game.startRound(uid, level, mode !== "solo" ? id : undefined, profile);
      const roundId = round.roundId;
      let otherRound;
      if (mode !== "solo") {
        otherRound = await game.startRound(opponent, level, id, otherProfile);
        now = round.starts + 1; round = await game.resumeRound(uid, roundId);
      }
      for (let i = 0; i < shared.QUESTIONS_PER_GAME; i++) {
        assert.equal(round.question.difficulty, level);
        assert.equal(round.question.reference, undefined);
        now = i === 2 ? round.deadline + 1100 : Math.max(now, round.starts + 1);
        round = await game.answerRound(uid, roundId, i, "right");
        if (otherRound) {
          await game.answerRound(opponent, otherRound.roundId, i, "a");
          await game.resumeRound(opponent, otherRound.roundId);
        }
        if (i < shared.QUESTIONS_PER_GAME - 1) {
          if (mode === "solo" || now < round.starts) assert.equal(round.question, null);
          if (mode === "solo") {
            now += 60_000; // Reading feedback never consumes the next question's time.
            round = await game.resumeRound(uid, roundId);
            assert.equal(round.deadline - round.starts, shared.TIME_LIMIT[level] * 1000);
          } else {
            now = Math.max(now, round.starts + 1);
            round = await game.resumeRound(uid, roundId);
          }
        }
      }
      assert.equal(round.finished, true);
      assert.equal(round.score, 4 * shared.LEVEL_INFO[level].weight);
      if (mode !== "solo") {
        assert.equal((await game.finishRound(uid, roundId)).activityId, roundId);
        assert.equal(docs.get("activities/" + roundId).fields.won.booleanValue, true);
        await game.finishRound(opponent, otherRound.roundId);
      } else {
        assert.equal((await game.finishRound(uid, roundId)).activityId, roundId);
      }
    }
  }
  now += 10_000;
  const sharedId = crypto.randomBytes(10).toString("hex");
  const sharedProfile = { ...profile, denomKey: "shared" };
  docs.set("matches/" + sharedId, {
    fields: {
      players: { arrayValue: { values: ["shared-a", "shared-b"].map(stringValue => ({ stringValue })) } },
      info: { mapValue: { fields: Object.fromEntries(["shared-a", "shared-b"].map(uid =>
        [uid, { mapValue: { fields: { denomKey: { stringValue: "shared" } } } }])) } },
      level: { stringValue: "easy" }, createdAt: { timestampValue: new Date(now).toISOString() },
    }, updateTime: "match",
  });
  await assert.rejects(() => game.startRound("shared-a", "easy", sharedId, sharedProfile), /confirm/);
  assert.equal((await game.battleConsent("shared-a", sharedId, "accept")).startsAt, null);
  await assert.rejects(() => game.startRound("shared-a", "easy", sharedId, sharedProfile), /confirm/);
  const consent = await game.battleConsent("shared-b", sharedId, "accept");
  assert.ok(consent.startsAt > now);
  now = consent.startsAt;
  const a = await game.startRound("shared-a", "easy", sharedId, sharedProfile);
  const b = await game.startRound("shared-b", "easy", sharedId, sharedProfile);
  for (let i = 0; i < 5; i++) {
    const av = await game.resumeRound("shared-a", a.roundId);
    const bv = await game.resumeRound("shared-b", b.roundId);
    now = Math.max(av.starts, bv.starts) + 1;
    await game.answerRound("shared-a", a.roundId, i, i === 0 ? "right" : "a");
    await game.answerRound("shared-b", b.roundId, i, "a");
  }
  await game.finishRound("shared-a", a.roundId);
  await game.finishRound("shared-b", b.roundId);
  assert.equal((await game.battleRematch("shared-a", sharedId, "accept")).matchId, null);
  const sharedRematch = await game.battleRematch("shared-b", sharedId, "accept");
  const sharedNext = await game.startRound("shared-a", "easy", sharedRematch.matchId, sharedProfile);
  assert.ok(sharedNext.starts > now, "Both accepted the same-denomination rematch.");
  assert.equal(docs.get("activities/" + a.roundId).fields.rankingAdjustment.integerValue, "-4");
  assert.equal(docs.get("activities/" + b.roundId).fields.rankingAdjustment.integerValue, "0");
  assert.equal(docs.get("denominations/shared").fields.rankingPoints.integerValue, "-3");
  const declinedId = crypto.randomBytes(10).toString("hex");
  docs.set("matches/" + declinedId, docs.get("matches/" + sharedId));
  assert.equal((await game.battleConsent("shared-a", declinedId, "decline")).declined, true);
  assert.equal((await game.battleConsent("shared-b", declinedId, "accept")).declined, true);
  console.log("Game security checks passed.");
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => { Date.now = realNow; });
