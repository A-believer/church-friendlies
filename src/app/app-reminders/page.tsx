import type { Metadata } from "next";
import AppReminders from "@/components/AppReminders";

export const metadata: Metadata = { title: "App & reminders | Church Friendlies" };

export default function AppRemindersPage() {
  return <AppReminders />;
}
