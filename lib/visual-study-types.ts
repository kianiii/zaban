export type Segment = { text: string; tone: "fixed" | "variable" };
export type Example = { parts: Segment[]; fa: string };
export type VisualCard = { en: string; fa: string; tile: number; note?: string };

export type PatternSlide = {
  kind: "pattern";
  title: string;
  formula: Segment[];
  meaning: string;
  use: string;
  examples: Example[];
  swap: string;
  mistake?: { wrong: string; right: string; note: string };
  tile: number;
};

export type CardSlide = {
  kind: "vocabulary" | "chunks" | "story";
  title: string;
  subtitle: string;
  cards: VisualCard[];
};

export type MemorySlide = {
  kind: "memory";
  title: string;
  subtitle: string;
  comparisons: { title: string; left: VisualCard; right: VisualCard; rule: string }[];
};

export type ReviewSlide = {
  kind: "review";
  title: string;
  formulas: Segment[][];
  words: string[];
  exercises: { prompt: string; answer: string; fa: string }[];
  prompts: { fa: string; answer: string }[];
};

export type VisualSlide = PatternSlide | CardSlide | MemorySlide | ReviewSlide;
export type VisualStudy = {
  lessonId: number;
  title: string;
  atlas: { path: string; columns: number; rows: number };
  slides: VisualSlide[];
};
