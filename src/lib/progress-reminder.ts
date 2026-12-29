const ROUND_KEY = "churchfriendlies.progressReminderRounds";

export function completedRoundCountForReminder() {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(ROUND_KEY) ?? "[]");
    return Array.isArray(value) ? value.length : 0;
  } catch {
    return 0;
  }
}

export function recordRoundForProgressReminder(roundId: string) {
  if (!roundId) return;
  try {
    const value: unknown = JSON.parse(localStorage.getItem(ROUND_KEY) ?? "[]");
    const rounds = Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
    if (rounds.includes(roundId)) return;
    localStorage.setItem(ROUND_KEY, JSON.stringify([...rounds.slice(-29), roundId]));
  } catch {
    // The reminder is optional; storage failures should not affect a finished round.
  }
}
