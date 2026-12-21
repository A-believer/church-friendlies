import { firestore } from "./admin-firestore";
import { firestoreTransport } from "./firestore-transport";
import { xpForLevel } from "./player-xp";

export const LEVEL_BANDS = [[1, 1], [2, 2], [3, 4], [5, 9], [10, 24], [25, 49], [50, 99], [100, 100]] as const;
type Aggregate = { result?: { aggregateFields?: Record<string, { integerValue?: string; doubleValue?: number }> } }[];
function bound(op: string, value: number) {
  return { fieldFilter: { field: { fieldPath: "xp" }, op, value: { integerValue: String(value) } } };
}
async function aggregate(aggregations: object[], filters: object[] = []) {
  const where = filters.length === 1 ? filters[0] : filters.length > 1
    ? { compositeFilter: { op: "AND", filters } } : undefined;
  const result = await firestore(":runAggregationQuery", { method: "POST", body: JSON.stringify({
    structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: "playerXp" }], ...(where ? { where } : {}) }, aggregations },
  }) }) as Aggregate;
  return result[0]?.result?.aggregateFields ?? {};
}
const number = (v?: { integerValue?: string; doubleValue?: number }) => Number(v?.integerValue ?? v?.doubleValue ?? 0);
export function adminProgression() {
  return firestoreTransport.memoize("admin-progression", 30_000, async () => {
    const [totals, referrals, bands, recent] = await Promise.all([
      aggregate([{ alias: "players", count: {} }, { alias: "xp", sum: { field: { fieldPath: "xp" } } }]),
      aggregate([{ alias: "referrals", sum: { field: { fieldPath: "referrals" } } }]),
      Promise.all(LEVEL_BANDS.map(async ([from, to]) => {
        const filters = [bound("GREATER_THAN_OR_EQUAL", xpForLevel(from))];
        if (to < 100) filters.push(bound("LESS_THAN", xpForLevel(to + 1)));
        const count = await aggregate([{ alias: "count", count: {} }], filters);
        return { from, to, players: number(count.count) };
      })),
      firestore("/referralRewards?pageSize=10&orderBy=createdAt%20desc") as Promise<{
        documents?: { name: string; fields: Record<string, { stringValue?: string; integerValue?: string; timestampValue?: string }> }[];
      }>,
    ]);
    return {
      players: number(totals.players), xp: number(totals.xp), referrals: number(referrals.referrals), bands,
      hardUnlocked: bands.filter(b => b.from >= 3).reduce((sum, b) => sum + b.players, 0),
      expertUnlocked: bands.filter(b => b.from >= 5).reduce((sum, b) => sum + b.players, 0),
      recent: (recent.documents ?? []).filter(d => d.fields.status?.stringValue !== "reversed").map(d => ({
        id: d.name.split("/").at(-1)!, referrer: d.fields.referrerUid?.stringValue ?? "",
        referred: d.fields.referredUid?.stringValue ?? "", xp: number(d.fields.xp),
        createdAt: d.fields.createdAt?.timestampValue ?? "",
      })),
    };
  });
}
