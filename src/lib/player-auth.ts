import { createHash } from "node:crypto";

// Instance-local cache. Only successful Firebase lookups are cached, and never past expiry.
const verified = new Map<string, { uid: string; until: number }>();
const pending = new Map<string, Promise<string | null>>();

// Used only when accepting a referral. Firebase supplies the account creation time.
export async function playerCreatedAt(request: Request, uid: string): Promise<number | null> {
  const token = request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9._-]+)$/)?.[1];
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!token || token.length > 8192 || !key) return null;
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(key)}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token }),
    cache: "no-store", signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const data = await res.json() as { users?: { localId?: string; createdAt?: string; disabled?: boolean }[] };
  const user = data.users?.[0];
  const created = Number(user?.createdAt);
  return user?.localId === uid && !user.disabled && Number.isFinite(created) && created > 0 ? created : null;
}

export async function verifiedPlayer(request: Request): Promise<string | null> {
  const token = request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9._-]+)$/)?.[1];
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!token || token.length > 8192 || !key) return null;
  const fingerprint = createHash("sha256").update(token).digest("hex");
  const cached = verified.get(fingerprint);
  if (cached && cached.until > Date.now()) return cached.uid;
  const existing = pending.get(fingerprint);
  if (existing) return existing;

  const lookup = async () => {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(key)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token }),
      cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      if (res.status === 429 || res.status >= 500) throw new Error("Identity service unavailable.");
      return null;
    }
    const data = await res.json() as { users?: { localId?: string; disabled?: boolean }[] };
    const user = data.users?.[0];
    if (!user?.localId || user.disabled) return null;
    let expires = 0;
    try { expires = Number(JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).exp) * 1000; } catch {}
    if (Number.isFinite(expires) && expires > Date.now()) {
      if (verified.size >= 1000) verified.delete(verified.keys().next().value!);
      verified.set(fingerprint, { uid: user.localId, until: Math.min(expires, Date.now() + 20_000) });
    }
    return user.localId;
  };
  const work = lookup();
  // Bound the number of distinct in-flight entries retained by this instance.
  if (pending.size >= 1000) return work;
  pending.set(fingerprint, work);
  try { return await work; } finally { if (pending.get(fingerprint) === work) pending.delete(fingerprint); }
}
