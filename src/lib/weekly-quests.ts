import type { Difficulty } from "./questions";

export type DayActivity = {
  rounds: number; correct: number; perfect: number; strong: number;
  solo: number; battle: number; daily: number; wins: number;
  levels: Partial<Record<Difficulty, number>>;
  win?: number; runs?: number; advancedRounds?: number; advancedPerfect?: number;
};
export type WeeklyLog = Record<string, DayActivity>;
export type WeeklyMetric = "rounds" | "days" | "correct" | "perfectDays" | "soloDays" |
  "battleDays" | "dailyDays" | "strongDays" | "advanced" | "mixedDays" | "wins" |
  "easy" | "medium" | "apologist" | "hard" | "expert" | "winDays" |
  "twoModesDays" | "allLevelsDays" | "runs" | "advancedRounds" | "advancedPerfectDays";
export type WeeklyQuest = { metric: WeeklyMetric; goal: number; title: string };

const labels: Record<WeeklyMetric, (n: number) => string> = {
  rounds: n => `Finish ${n} rounds with at least one correct answer`,
  days: n => `Learn on ${n} different days`,
  correct: n => `Answer ${n} questions correctly`,
  perfectDays: n => `Get a perfect 5/5 on ${n} different days`,
  soloDays: n => `Score in Solo Walk on ${n} different days`,
  battleDays: n => `Score in Church Battle on ${n} different days`,
  dailyDays: n => `Score in the daily challenge on ${n} different days`,
  strongDays: n => `Score at least 4/5 in a round on ${n} different days`,
  advanced: n => `Answer ${n} Apologist, Theologian or Elder questions correctly`,
  mixedDays: n => `Answer questions from at least 3 difficulties correctly on ${n} different days`,
  wins: n => `Win ${n} Church Battles`,
  winDays: n => `Win a Church Battle on ${n} different days`,
  twoModesDays: n => `Score in two different game modes on ${n} different days`,
  allLevelsDays: n => `Answer all five difficulties correctly on ${n} different days`,
  runs: n => `Get three answers in a row correct in ${n} rounds`,
  advancedRounds: n => `Get at least three advanced questions right in each of ${n} rounds`,
  advancedPerfectDays: n => `Get 5/5 with at least three advanced answers on ${n} different days`,
  easy: n => `Answer ${n} Beginner questions correctly`,
  medium: n => `Answer ${n} Enthusiast questions correctly`,
  apologist: n => `Answer ${n} Apologist questions correctly`,
  hard: n => `Answer ${n} Theologian questions correctly`,
  expert: n => `Answer ${n} Elder questions correctly`,
};

// Weeks start Monday at 00:00 UTC. Each row is a complete ten-quest plan.
export const WEEKLY_PLAN_START = "2026-12-21";
type Plan = { name: string; goals: [WeeklyMetric, number][] };
export const WEEKLY_PLAN: Plan[] = [
  { name: "Foundations", goals: [["days",5],["rounds",15],["correct",50],["perfectDays",2],["soloDays",3],["battleDays",3],["dailyDays",4],["strongDays",3],["advanced",12],["mixedDays",3]] },
  { name: "Scripture Connections", goals: [["days",6],["rounds",18],["correct",60],["strongDays",4],["dailyDays",5],["battleDays",2],["medium",15],["apologist",10],["allLevelsDays",2],["winDays",2]] },
  { name: "Faithful Witnesses", goals: [["days",5],["rounds",20],["correct",65],["perfectDays",3],["soloDays",4],["battleDays",3],["dailyDays",4],["easy",15],["runs",12],["twoModesDays",3]] },
  { name: "Prophets and Promises", goals: [["days",6],["rounds",18],["correct",65],["strongDays",4],["dailyDays",5],["soloDays",4],["apologist",15],["hard",8],["advancedRounds",5],["wins",4]] },
  { name: "The Gospel Journey", goals: [["days",5],["rounds",22],["correct",75],["perfectDays",3],["battleDays",4],["dailyDays",4],["medium",20],["advanced",20],["advancedPerfectDays",2],["mixedDays",4]] },
  { name: "Acts and the Church", goals: [["days",6],["rounds",20],["correct",70],["soloDays",4],["battleDays",3],["dailyDays",5],["apologist",18],["twoModesDays",4],["perfectDays",3],["winDays",3]] },
  { name: "Letters and Arguments", goals: [["days",6],["rounds",24],["correct",80],["strongDays",5],["dailyDays",5],["battleDays",4],["advanced",25],["hard",12],["allLevelsDays",3],["runs",16]] },
  { name: "Covenants in Context", goals: [["days",5],["rounds",22],["correct",75],["soloDays",5],["battleDays",3],["dailyDays",4],["apologist",20],["hard",12],["expert",5],["advancedRounds",8]] },
  { name: "Wisdom and Interpretation", goals: [["days",6],["rounds",25],["correct",85],["perfectDays",4],["dailyDays",5],["battleDays",4],["advanced",30],["hard",15],["expert",8],["advancedPerfectDays",3]] },
  { name: "The Whole Counsel", goals: [["days",7],["rounds",28],["correct",95],["strongDays",5],["soloDays",5],["winDays",4],["dailyDays",6],["hard",15],["expert",10],["allLevelsDays",4]] },
];

export function weeklyPlan(week: string) {
  const offset = Math.floor((Date.parse(week) - Date.parse(WEEKLY_PLAN_START)) / 604800000);
  const plan = WEEKLY_PLAN[((offset % WEEKLY_PLAN.length) + WEEKLY_PLAN.length) % WEEKLY_PLAN.length] ?? WEEKLY_PLAN[0];
  return { name: plan.name, quests: plan.goals.map(([metric, goal]) => ({ metric, goal, title: labels[metric](goal) })) };
}

export function weeklyValue(log: WeeklyLog | undefined, metric: WeeklyMetric): number {
  const days = Object.values(log ?? {});
  const sum = (fn: (day: DayActivity) => number) => days.reduce((n, day) => n + fn(day), 0);
  switch (metric) {
    case "days": return days.length;
    case "perfectDays": return sum(d => Number(d.perfect > 0));
    case "strongDays": return sum(d => Number(d.strong > 0));
    case "soloDays": return sum(d => Number(d.solo > 0));
    case "battleDays": return sum(d => Number(d.battle > 0));
    case "dailyDays": return sum(d => Number(d.daily > 0));
    case "mixedDays": return sum(d => Number(Object.values(d.levels).filter(n => n > 0).length >= 3));
    case "allLevelsDays": return sum(d => Number(["easy", "medium", "apologist", "hard", "expert"].every(level => (d.levels[level as Difficulty] ?? 0) > 0)));
    case "twoModesDays": return sum(d => Number([d.solo, d.battle, d.daily].filter(n => n > 0).length >= 2));
    case "winDays": return sum(d => Number((d.win ?? 0) > 0));
    case "advancedPerfectDays": return sum(d => Number((d.advancedPerfect ?? 0) > 0));
    case "runs": case "advancedRounds": return sum(d => d[metric] ?? 0);
    case "advanced": return sum(d => (d.levels.apologist ?? 0) + (d.levels.hard ?? 0) + (d.levels.expert ?? 0));
    case "easy": case "medium": case "apologist": case "hard": case "expert":
      return sum(d => d.levels[metric] ?? 0);
    default: return sum(d => d[metric]);
  }
}
