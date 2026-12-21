import { ensureSignedIn } from "./firebase";

const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export async function gameRequest<T>(body: object): Promise<T> {
  const user = await ensureSignedIn();
  const token = await user.getIdToken();
  const action = (body as { action?: string }).action;
  // Answers are idempotent by round and index. A solo start creates a new round.
  const retryable = action === "answer" || action === "resume";
  for (let attempt = 0; ; attempt++) {
    let response: Response;
    try {
      response = await fetch("/api/game", {
        method: "POST", cache: "no-store", signal: AbortSignal.timeout(12000),
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body),
      });
    } catch (error) {
      if (!retryable || attempt >= 2) throw error;
      await pause(350 * 2 ** attempt + Math.random() * 200);
      continue;
    }
    if (retryable && response.status === 503 && attempt < 2) {
      await pause(350 * 2 ** attempt + Math.random() * 200);
      continue;
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Game service unavailable.");
    return data as T;
  }
}
