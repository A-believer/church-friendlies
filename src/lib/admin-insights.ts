import { firestore } from "./admin-firestore";
import { firestoreTransport } from "./firestore-transport";
import { normalizeCountry } from "./locations";

type Field = { stringValue?: string; integerValue?: string; booleanValue?: boolean; timestampValue?: string };
type Doc = { name: string; fields: Record<string, Field> };

async function scan(collectionId: string, fields: string[]) {
  const result: Doc[] = [];
  let cursor = "";
  do {
    const query = { from: [{ collectionId }], select: { fields: fields.map(fieldPath => ({ fieldPath })) },
      orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }], limit: 300,
      ...(cursor ? { startAt: { values: [{ referenceValue: cursor }], before: false } } : {}) };
    const rows = await firestore(":runQuery", { method: "POST", body: JSON.stringify({ structuredQuery: query }) }) as { document?: Doc }[];
    const docs = rows.flatMap(r => r.document ? [r.document] : []);
    result.push(...docs);
    cursor = docs.length === 300 ? docs[docs.length - 1].name : "";
  } while (cursor);
  return result;
}

const str = (f: Record<string, Field>, k: string) => f[k]?.stringValue ?? "";
const options = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a,b) => a.localeCompare(b));
async function loadData() {
  const [activities, players] = await Promise.all([
    scan("activities", ["uid","mode","voided","createdAt","country","level","denomName"]),
    scan("players", ["displayName","denomName","country","updatedAt"]),
  ]);
  return { activities, players };
}
function dataset() { return firestoreTransport.memoize("admin-insight-dataset", 60_000, loadData); }

export async function tableInsights(kind: string, params: URLSearchParams) {
  const data = await dataset();
  const docs = kind === "players" ? data.players : data.activities;
  const search = (params.get("search") ?? "").trim().toLowerCase();
  const country = params.get("country") ?? "";
  const mode = params.get("filter") ?? "";
  const status = params.get("status") ?? "";
  const level = params.get("level") ?? "";
  const matches = docs.filter(d => {
    const f = d.fields;
    return (!country || normalizeCountry(str(f,"country")) === normalizeCountry(country))
      && (!mode || str(f,"mode") === mode)
      && (!status || (f.voided?.booleanValue === true) === (status === "voided"))
      && (!level || (str(f,"level") || "legacy") === level)
      && (!search || [d.name, ...["uid","displayName","denomName","country"].map(k => str(f,k))].some(v => v.toLowerCase().includes(search)));
  });
  return { total: docs.length, matching: matches.length,
    countries: options(docs.map(d => str(d.fields,"country")).filter(Boolean).map(value => {
      const canonical = normalizeCountry(value);
      return value.length === 2 ? canonical.replace(/\b\w/g, c => c.toUpperCase()) : value;
    })),
    modes: options(docs.map(d => str(d.fields,"mode"))),
    levels: options(docs.map(d => str(d.fields,"level") || "legacy")),
    statuses: options(docs.map(d => d.fields.voided?.booleanValue ? "voided" : "active")) };
}

export function playerInsights() {
  return firestoreTransport.memoize("admin-player-insights", 60_000, async () => {
    const { activities } = await dataset();
    const now = new Date();
    const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const periods = [{ key:"all", label:"All time", since: 0 }, { key:"day", label:"Today (UTC)", since: midnight },
      { key:"week", label:"Last 7 days (rolling)", since: now.getTime()-7*86400000 },
      { key:"month", label:"Last 30 days (rolling)", since: now.getTime()-30*86400000 }];
    const valid = activities.filter(d => d.fields.voided?.booleanValue === false &&
      ["solo","battle"].includes(str(d.fields,"mode")));
    const days = Array.from({ length: 7 }, (_, i) => new Date(midnight - (6-i)*86400000).toISOString().slice(0,10));
    const daily = days.map(day => {
      const rows = valid.filter(d => d.fields.createdAt?.timestampValue?.slice(0,10) === day);
      return { day, solo: rows.filter(d => str(d.fields,"mode") === "solo").length,
        battle: rows.filter(d => str(d.fields,"mode") === "battle").length,
        players: new Set(rows.map(d => str(d.fields,"uid")).filter(Boolean)).size };
    });
    return { updatedAt: now.toISOString(), daily, periods: periods.map(p => {
      const rows = valid.filter(d => {
        const time = Date.parse(d.fields.createdAt?.timestampValue ?? "");
        return time >= p.since && time <= now.getTime();
      });
      return { key:p.key, label:p.label, players: new Set(rows.map(d => str(d.fields,"uid")).filter(Boolean)).size,
        results: rows.length };
    }) };
  });
}
