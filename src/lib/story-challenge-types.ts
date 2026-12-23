export type StoryRoundResult = {
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
  choice: number;
};

export type StoryRoundView = {
  id: string;
  step: number;
  deadline: number;
  serverNow: number;
  question: { prompt: string; options: string[] };
  reveal?: { choice: number; correct: number; explanation: string };
  finished: boolean;
  score: number;
  xp: number;
  awarded: boolean;
  results?: StoryRoundResult[];
};
