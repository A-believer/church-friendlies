import { NextResponse } from "next/server";
import { adminConfigured, createSession, isAdmin, passwordMatches, sameOrigin, SESSION_COOKIE, SESSION_SECONDS } from "@/lib/admin-auth";


const attempts = new Map<string, { count: number; until: number }>();

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  return await isAdmin()
    ? NextResponse.json({ ok: true }, { headers })
    : NextResponse.json({ error: "Sign in required." }, { status: 401, headers });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  if (!adminConfigured()) return NextResponse.json({ error: "Admin is not configured." }, { status: 503 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const now = Date.now();
  for (const [key, entry] of attempts) if (entry.until <= now) attempts.delete(key);
  const entry = attempts.get(ip) ?? { count: 0, until: now + 15 * 60_000 };
  if (entry.count >= 10) return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  const body = await request.json().catch(() => null);
  if (typeof body?.password !== "string" || !passwordMatches(body.password)) {
    entry.count++;
    attempts.set(ip, entry);
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }
  attempts.delete(ip);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, createSession(), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: SESSION_SECONDS,
  });
  return response;
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}
