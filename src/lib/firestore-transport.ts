// Instance-local coordination. Serverless instances do not share this cache.
type Result = { ok: boolean; status: number; data: unknown };
type Fetcher = (url: string, init: RequestInit) => Promise<Response>;
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export function createFirestoreTransport(fetcher: Fetcher = (url, init) => fetch(url, init)) {
  let active = 0;
  let generation = 0;
  const waiting: (() => void)[] = [];
  const cache = new Map<string, { expires: number; value: unknown }>();
  const pending = new Map<string, Promise<unknown>>();
  const reports = new Map<string, { expires: number; value: unknown }>();
  const reportPending = new Map<string, Promise<unknown>>();
  async function acquire() {
    if (active < 3) { active++; return; }
    await new Promise<void>(resolve => waiting.push(resolve));
  }
  function release() {
    const next = waiting.shift();
    if (next) next(); else active--;
  }
  function invalidate() {
    generation++;
    cache.clear();
    pending.clear();
    reports.clear();
    reportPending.clear();
  }
  async function memoize<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
    const hit = reports.get(key);
    if (hit && hit.expires > Date.now()) return hit.value as T;
    const existing = reportPending.get(key);
    if (existing) return await existing as T;
    const version = generation;
    const work = load().then(value => {
      if (version === generation) {
        if (reports.size >= 16) reports.delete(reports.keys().next().value!);
        reports.set(key, { expires: Date.now() + ttl, value });
      }
      return value;
    });
    reportPending.set(key, work);
    try { return await work; } finally { if (reportPending.get(key) === work) reportPending.delete(key); }
  }
  async function send(url: string, init: RequestInit, read: boolean): Promise<Result> {
    for (let attempt = 0; ; attempt++) {
      await acquire();
      let response: Response;
      let data: unknown;
      try {
        response = await fetcher(url, init);
        data = await response.json().catch(() => null);
      } finally { release(); }
      const detail = data as { error?: { message?: string; status?: string } } | null;
      const message = detail?.error?.message ?? "";
      const permanentQuota = /daily|per.day|per_day|billing|quota.*day/i.test(message);
      if (read && attempt < 2 && [429, 503].includes(response.status) && !permanentQuota) {
        const retryAfter = response.headers.get("retry-after");
        const seconds = retryAfter ? Number(retryAfter) : NaN;
        const dateDelay = retryAfter && !Number.isFinite(seconds) ? Date.parse(retryAfter) - Date.now() : NaN;
        const requested = Number.isFinite(seconds) ? seconds * 1000 : dateDelay;
        if (Number.isFinite(requested) && requested > 3000) return { ok: false, status: response.status, data };
        await sleep(Math.max(0, Number.isFinite(requested) ? requested : 0) + 250 * 2 ** attempt + Math.random() * 250);
        continue;
      }
      return { ok: response.ok, status: response.status, data };
    }
  }
  async function request(url: string, init: RequestInit = {}, invalidateOnWrite = true, cacheReads = true): Promise<Result> {
    const method = (init.method ?? "GET").toUpperCase();
    const read = method === "GET" || (method === "POST" && /:(runQuery|runAggregationQuery)(\?|$)/.test(url));
    // Cache queries and collection listings briefly. Individual document reads stay fresh.
    const cacheable = cacheReads && read && (method === "POST" || url.includes("pageSize="));
    const key = JSON.stringify([method, url, init.body ?? ""]);
    const now = Date.now();
    const hit = cache.get(key);
    if (cacheable && hit && hit.expires > now) return { ok: true, status: 200, data: hit.value };
    if (cacheable) {
      const existing = pending.get(key);
      if (existing) {
        try { return { ok: true, status: 200, data: await existing }; }
        catch (error) {
          if (error instanceof FirestoreResponseError) return error.result;
          throw error;
        }
      }
    }
    if (!cacheable) {
      const result = await send(url, init, read);
      if (!read && result.ok && invalidateOnWrite) invalidate();
      return result;
    }
    const version = generation;
    const work = send(url, init, true).then(result => {
      // Errors must reach every waiter and must never be cached as successful responses.
      if (!result.ok) throw new FirestoreResponseError(result);
      if (version === generation) {
        if (cache.size >= 64) cache.delete(cache.keys().next().value!);
        cache.set(key, { expires: Date.now() + 10_000, value: result.data });
      }
      return result.data;
    });
    pending.set(key, work);
    try { return { ok: true, status: 200, data: await work }; }
    catch (error) {
      if (error instanceof FirestoreResponseError) return error.result;
      throw error;
    } finally { if (pending.get(key) === work) pending.delete(key); }
  }
  return { request, invalidate, memoize };
}

class FirestoreResponseError extends Error {
  constructor(public result: Result) { super("Firestore request failed."); }
}

export const firestoreTransport = createFirestoreTransport();
