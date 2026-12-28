export type DuelResult = {
  matchId: string; opponent: string; level: string; correct: number; opponentCorrect: number;
  outcome: "win" | "loss" | "draw"; date: string; xp: number;
};
export type DuelHistory = {
  played: number; wins: number; perfects: number; comebacks: number;
  xpDay: string; xpCount: number; recent: DuelResult[];
};
export type DuelReview = {
  questionId: string;
  question: string; reference: string; yourAnswer: string | null; friendAnswer: string | null;
  correctAnswer: string; yourCorrect: boolean; friendCorrect: boolean;
}[];
export const emptyDuelHistory = (): DuelHistory => ({
  played: 0, wins: 0, perfects: 0, comebacks: 0, xpDay: "", xpCount: 0, recent: [],
});
export function duelBadges(history: DuelHistory) {
  return [
    { title: "First Duel", description: "Complete a friendly duel", earned: history.played >= 1 },
    { title: "Bible Champion", description: "Win 5 friendly duels", earned: history.wins >= 5 },
    { title: "Perfect Duel", description: "Answer all 5 correctly", earned: history.perfects >= 1 },
    { title: "Comeback", description: "Win a rematch after losing", earned: history.comebacks >= 1 },
    { title: "Duel Veteran", description: "Complete 20 friendly duels", earned: history.played >= 20 },
  ];
}
export function recordDuel(history: DuelHistory, result: DuelResult, comeback: boolean): DuelHistory {
  if (history.recent.some(r => r.matchId === result.matchId)) return history;
  const day = result.date.slice(0, 10);
  const count = history.xpDay === day ? history.xpCount : 0;
  return {
    played: history.played + 1, wins: history.wins + Number(result.outcome === "win"),
    perfects: history.perfects + Number(result.correct === 5),
    comebacks: history.comebacks + Number(comeback && result.outcome === "win"),
    xpDay: day, xpCount: count + Number(result.xp > 0), recent: [result, ...history.recent].slice(0, 12),
  };
}
