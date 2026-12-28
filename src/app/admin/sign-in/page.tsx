"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandMark from "@/components/BrandMark";
import SectionArt from "@/components/SectionArt";

function safeReturnTo(value: string | null) {
  if (!value || !value.startsWith("/admin") || value.startsWith("//") || value.startsWith("/admin/sign-in")) return "/admin";
  return value;
}

export default function AdminSignInPage() {
  const router = useRouter();
  const [returnTo] = useState(() => safeReturnTo(typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("returnTo")));
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [checking, setChecking] = useState(true);
  const [checkError, setCheckError] = useState("");

  const checkSession = useCallback(async () => {
    setChecking(true); setCheckError("");
    try {
      const response = await fetch("/api/admin/session", { cache: "no-store" });
      if (response.ok) router.replace(returnTo);
      else if (response.status !== 401) setCheckError("The admin service could not check your session.");
    } catch {
      setCheckError("Could not connect to the admin service.");
    } finally { setChecking(false); }
  }, [returnTo, router]);

  useEffect(() => { void checkSession(); }, [checkSession]);

  async function login(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 401) throw new Error("That password didn’t match. Check it and try again.");
        if (response.status === 429) throw new Error("Too many attempts. Wait a little before trying again.");
        if (response.status === 503) throw new Error("Admin sign in is not configured. Contact the site administrator.");
        throw new Error("Could not sign in. Check your connection and try again.");
      }
      setPassword(""); router.replace(returnTo);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in. Try again.");
    } finally { setBusy(false); }
  }

  return <div className="admin-shell">
    <header className="admin-topbar">
      <Link href="/" className="admin-brand"><BrandMark size={34} /><span>Church Friendlies</span></Link>
      <span className="admin-topbar-label">Administration</span>
    </header>
    {checkError && <p className="admin-error" role="alert">{checkError} <button className="admin-button" onClick={() => void checkSession()}>Retry</button></p>}
    {checking ? <p role="status" className="admin-loading">Checking admin session…</p> : <form onSubmit={login} className="admin-panel admin-signin grid gap-3">
      <SectionArt kind="admin" className="admin-signin-art" />
      <p className="admin-eyebrow">Administration</p>
      <h1 className="text-xl font-black">Admin sign in</h1>
      <p className="admin-note">Enter the administrator password to open the dashboard.</p>
      <label htmlFor="admin-password">Password</label>
      <div className="admin-password-field">
        <input id="admin-password" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password}
          aria-describedby={error ? "admin-password-error" : capsLock ? "admin-caps-lock" : undefined}
          aria-invalid={Boolean(error)} onKeyUp={event => setCapsLock(event.getModifierState("CapsLock"))}
          onChange={event => { setPassword(event.target.value); if (error) setError(""); }} className="admin-input" />
        <button type="button" className="admin-button" onClick={() => setShowPassword(value => !value)}>{showPassword ? "Hide" : "Show"}</button>
      </div>
      {capsLock && <p id="admin-caps-lock" className="admin-note">Caps Lock is on.</p>}
      {error && <p id="admin-password-error" role="alert" className="admin-error">{error}</p>}
      <button disabled={busy} className="admin-primary">{busy ? "Signing in…" : "Sign in"}</button>
    </form>}
  </div>;
}
