import { ensureSignedIn } from "./firebase";
export async function gameRequest<T>(body: object): Promise<T> {
  const user = await ensureSignedIn();
  const token = await user.getIdToken();
  const res = await fetch("/api/game", { method: "POST", cache: "no-store",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Game service unavailable.");
  return data as T;
}
