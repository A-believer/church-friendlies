import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "ff_admin";
export const SESSION_SECONDS = 60 * 60 * 8;

export function adminConfigured() {
  return (process.env.ADMIN_PASSWORD?.length ?? 0) >= 12 &&
    (process.env.ADMIN_SESSION_SECRET?.length ?? 0) >= 32;
}
function hash(value: string) {
  return createHash("sha256").update(value).digest();
}
export function passwordMatches(value: string) {
  return adminConfigured() && timingSafeEqual(hash(value), hash(process.env.ADMIN_PASSWORD!));
}
function sign(value: string) {
  return createHmac("sha256", process.env.ADMIN_SESSION_SECRET!).update(value).digest("base64url");
}
export function createSession() {
  const payload = `${Math.floor(Date.now() / 1000) + SESSION_SECONDS}.${randomBytes(16).toString("hex")}`;
  return `${payload}.${sign(payload)}`;
}
export async function isAdmin() {
  if (!adminConfigured()) return false;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return false;
  const [exp, nonce, signature, extra] = token.split(".");
  if (!exp || !nonce || !signature || extra || !/^\d+$/.test(exp) || Number(exp) <= Date.now() / 1000) return false;
  return timingSafeEqual(hash(signature), hash(sign(`${exp}.${nonce}`)));
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}
