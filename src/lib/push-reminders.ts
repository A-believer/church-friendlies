import { createHash } from "node:crypto";

export type ReminderPreferences = { daily: boolean; weekly: boolean; encouragement: boolean };
export type ReminderLanguage = "en" | "es" | "fr";
export const defaultReminders: ReminderPreferences = { daily: true, weekly: true, encouragement: true };

export function validTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 80) return false;
  try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; }
}

export function tokenId(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function validPushToken(value: unknown): value is string {
  return typeof value === "string" && value.length >= 30 && value.length <= 4096 && /^[A-Za-z0-9_:.-]+$/.test(value);
}

export function validPreferences(value: unknown): value is ReminderPreferences {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  return typeof p.daily === "boolean" && typeof p.weekly === "boolean" && typeof p.encouragement === "boolean";
}

export function reminderSlot(at: Date, timeZone: string, preferences: ReminderPreferences) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "2-digit", hourCycle: "h23",
  }).formatToParts(at);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)?.value ?? "";
  const date = `${part("year")}-${part("month")}-${part("day")}`;
  const hour = Number(part("hour"));
  const day = part("weekday");
  // Two-hour windows allow a missed hourly run to be retried.
  const kind: "daily" | "weekly" | "encouragement" | null = preferences.daily && hour >= 9 && hour < 11 ? "daily"
    : preferences.weekly && day === "Mon" && hour >= 12 && hour < 14 ? "weekly"
    : preferences.encouragement && ["Tue", "Thu", "Sat"].includes(day) && hour >= 17 && hour < 19 ? "encouragement" : null;
  if (!kind) return null;
  const content = {
    daily: { title: "Your daily challenge is ready", body: "Five Bible questions are waiting for you.", url: "/daily" },
    weekly: { title: "New weekly challenges", body: "Explore this week’s learning goals and start playing.", url: "/#weekly-challenges" },
    encouragement: { title: "Time for a little Bible trivia?", body: "Take a quick Solo Walk and keep your learning habit going.", url: "/solo" },
  }[kind];
  return { key: `${date}:${kind}`, kind, ...content };
}
