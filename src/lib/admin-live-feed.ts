import { firestore } from "./admin-firestore";
import { firestoreTransport } from "./firestore-transport";

type Field = { stringValue?: string; integerValue?: string; booleanValue?: boolean; timestampValue?: string;
  mapValue?: { fields: Record<string, Field> }; arrayValue?: { values: Field[] } };
type Doc = { name: string; fields: Record<string, Field> };
type Summary = { uid: string; denomination: string; mode: string; level: string; finished: boolean; score: number; questionsAnswered: number };
export type FeedEvent = { id: string; at: string; type: string; name: string; denomination: string; detail: string };
async function query(collectionId: string, order: string, limit: number, filter?: object) {
  const structuredQuery = { from: [{ collectionId }], orderBy: [{ field: { fieldPath: order }, direction: "DESCENDING" }],
    limit, ...(filter ? { where: filter } : {}) };
  const rows = await firestore(":runQuery", { method: "POST", body: JSON.stringify({ structuredQuery }) }) as { document?: Doc }[];
  return rows.flatMap(r => r.document ? [r.document] : []);
}
export function adminLiveFeed() {
  return firestoreTransport.memoize("admin-live-feed", 5_000, async () => {
    const now = new Date();
    const [active, recent, queue, matches, results, recorded, visits, profiles, storyProgress, parties] = await Promise.all([
      query("gameRounds", "adminActiveUntil", 100, { fieldFilter: { field: { fieldPath: "adminActiveUntil" }, op: "GREATER_THAN", value: { timestampValue: now.toISOString() } } }),
      query("gameRounds", "adminUpdatedAt", 40),
      query("queue", "heartbeat", 100),
      query("matches", "createdAt", 50),
      query("activities", "createdAt", 30),
      query("adminGameEvents", "createdAt", 60),
      query("visitors", "firstSeen", 15),
      query("players", "updatedAt", 30),
      query("storyProgress", "updatedAt", 30),
      query("parties", "expireAt", 100),
    ]);
    const names = new Map<string, string>();
    const ids = new Set<string>();
    function summary(d: Doc): Summary | null {
      try { return JSON.parse(d.fields.adminSummary?.stringValue ?? "null") as Summary | null; } catch { return null; }
    }
    active.forEach(d => { const s = summary(d); if (s) ids.add(s.uid); });
    recent.forEach(d => { const s = summary(d); if (s) ids.add(s.uid); });
    queue.forEach(d => { if (d.fields.uid?.stringValue) ids.add(d.fields.uid.stringValue); });
    matches.forEach(d => d.fields.players?.arrayValue?.values?.forEach(v => { if (v.stringValue) ids.add(v.stringValue); }));
    results.forEach(d => { if (d.fields.uid?.stringValue) ids.add(d.fields.uid.stringValue); });
    recorded.forEach(d => { if (d.fields.uid?.stringValue) ids.add(d.fields.uid.stringValue); });
    const sample = [...active, ...recent, ...queue, ...matches, ...results, ...recorded][0];
    const root = sample?.name.split("/documents/")[0] + "/documents/";
    async function batch(paths: string[]) {
      const found: Doc[] = [];
      for (let i = 0; i < paths.length; i += 100) {
        const rows = await firestore(":batchGet", { method: "POST", body: JSON.stringify({
          documents: paths.slice(i,i+100).map(p => root + p),
        }) }, false) as { found?: Doc }[];
        found.push(...rows.flatMap(r => r.found ? [r.found] : []));
      }
      return found;
    }
    // Batch reads avoid a request for every participant.
    const participantProfiles = await batch([...ids].filter(Boolean).map(uid => `players/${uid}`));
    for (const d of participantProfiles) names.set(d.name.split("/").at(-1)!, d.fields.displayName?.stringValue || "Guest");
    const name = (uid: string) => names.get(uid) || "Guest";
    const games = active.flatMap(d => {
      const s = summary(d);
      return s && !s.finished ? [{ id: d.name.split("/").at(-1)!, name: name(s.uid), denomination: s.denomination,
        mode: s.mode, level: s.level, score: s.score, questionsAnswered: s.questionsAnswered }] : [];
    });
    const waiting = queue.filter(d => d.fields.status?.stringValue === "waiting" &&
      now.getTime()-Date.parse(d.fields.heartbeat?.timestampValue ?? "") < 25_000).map(d => ({
        id: d.fields.uid?.stringValue ?? "", name: name(d.fields.uid?.stringValue ?? ""), denomination: d.fields.denomName?.stringValue ?? "Unknown" }));
    const recentMatches = matches.filter(d => now.getTime()-Date.parse(d.fields.createdAt?.timestampValue ?? "") < 180_000);
    const finishedMatches = new Set<string>();
    const progress = await batch(recentMatches.flatMap(d => (d.fields.players?.arrayValue?.values ?? [])
      .filter(v => v.stringValue).map(v => `matches/${d.name.split("/").at(-1)}/progress/${v.stringValue}`)));
    for (const d of recentMatches) {
      const records = progress.filter(p => p.name.includes(`/matches/${d.name.split("/").at(-1)}/progress/`));
      if (records.length === 2 && records.every(p => p.fields.done?.booleanValue)) finishedMatches.add(d.name.split("/").at(-1)!);
    }
    const battles = recentMatches
      .map(d => ({ id: d.name.split("/").at(-1)!, at: d.fields.createdAt?.timestampValue ?? "",
        players: (d.fields.players?.arrayValue?.values ?? []).map(v => ({ name: name(v.stringValue ?? ""),
          denomination: d.fields.info?.mapValue?.fields?.[v.stringValue ?? ""]?.mapValue?.fields?.denomName?.stringValue ?? "Unknown" })) }));
    const completedIds = new Set(recorded.filter(d => d.fields.kind?.stringValue === "completed")
      .map(d => d.name.split("/").at(-1)!.replace(/-completed$/, "")));
    const recentParties = parties.flatMap(d => {
      try {
        const state = JSON.parse(d.fields.state?.stringValue ?? "null") as {
          code?: string; mode?: string; status?: string; players?: { name?: string }[]; updatedAt?: number;
        } | null;
        if (!state || !Number.isFinite(state.updatedAt) || now.getTime() - Number(state.updatedAt) > 180_000) return [];
        return [{ id: state.code ?? d.name.split("/").at(-1)!, at: new Date(Number(state.updatedAt)).toISOString(),
          names: (state.players ?? []).map(player => player.name).filter((value): value is string => Boolean(value)),
          mode: state.mode ?? "Party", status: state.status ?? "active" }];
      } catch { return []; }
    });
    const events: FeedEvent[] = [
      ...recorded.map(d => ({ id: d.name, at: d.fields.createdAt?.timestampValue ?? "",
        type: d.fields.kind?.stringValue === "completed" ? "Game completed" : "Game started",
        name: name(d.fields.uid?.stringValue ?? ""), denomination: d.fields.denomination?.stringValue ?? "Unknown",
        detail: `${d.fields.mode?.stringValue ?? "Game"} · ${d.fields.level?.stringValue ?? ""} · ${d.fields.score?.integerValue ?? "0"} points` })),
      ...results.filter(d => d.fields.voided?.booleanValue || !completedIds.has(d.name.split("/").at(-1)!))
        .map(d => ({ id: d.name, at: d.fields.createdAt?.timestampValue ?? "", type: d.fields.voided?.booleanValue ? "Voided result" : "Game result",
        name: name(d.fields.uid?.stringValue ?? ""), denomination: d.fields.denomName?.stringValue ?? "Unknown",
        detail: `${d.fields.mode?.stringValue ?? "Game"} · ${d.fields.points?.integerValue ?? "0"} points` })),
      ...battles.map(b => ({ id: b.id, at: b.at, type: "Battle matched", name: b.players.map(p => p.name).join(" / "),
        denomination: b.players.map(p => p.denomination).join(" / "), detail: "Match created" })),
      ...visits.map(d => ({ id: d.name, at: d.fields.firstSeen?.timestampValue ?? "", type: "First tracked visit",
        name: "Visitor", denomination: "Browser visit", detail: "New browser ID recorded" })),
      ...profiles.map(d => ({ id: d.name, at: d.fields.updatedAt?.timestampValue ?? "", type: "Player profile updated",
        name: d.fields.displayName?.stringValue || "Guest", denomination: d.fields.denomName?.stringValue ?? "Unknown church",
        detail: d.fields.country?.stringValue ?? "Country not set" })),
      ...storyProgress.map(d => ({ id: d.name, at: d.fields.updatedAt?.timestampValue ?? "", type: "Story progress updated",
        name: d.fields.displayName?.stringValue || "Guest", denomination: "Scripture Trails",
        detail: "Saved story progress" })),
      ...recentParties.map(p => ({ id: `party-${p.id}`, at: p.at, type: "Party room activity",
        name: p.names.join(" / ") || "Party players", denomination: "Party mode", detail: `${p.mode} · ${p.status}` })),
    ].sort((a,b) => b.at.localeCompare(a.at)).slice(0,60);
    return { updatedAt: now.toISOString(), games, waiting, battles: battles.filter(b => !finishedMatches.has(b.id)), events };
  });
}
