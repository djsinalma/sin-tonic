// The standard SIN & TONIC running order and how a host's custom setup is turned into a list of rounds.
export interface RoundTemplate {
  key: string;
  name: string;
  tagline: string;
  difficulties: number[]; // 1 easy, 2 medium, 3 hard, 4 expert
  categories: string[] | null; // category slugs, null = all picked categories
  multiplier: number;
  spread?: boolean; // prefer a different category for every question
}

const WARM_UP: RoundTemplate = { key: "warmup", name: "Warm-Up", tagline: "Easy ones to get the whole crew on the floor.", difficulties: [1], categories: null, multiplier: 1, spread: true };
const UNDERGROUND: RoundTemplate = { key: "underground", name: "Underground Knowledge", tagline: "Club culture, artists, labels and music history.", difficulties: [2], categories: ["berlin", "clubs", "labels", "rave", "techno"], multiplier: 1 };
const GENRES: RoundTemplate = { key: "genres", name: "Genre Classics", tagline: "Techno, house, trance and hardcore.", difficulties: [2, 3], categories: ["techno", "house", "trance", "trackid"], multiplier: 1 };
const LEGENDARY: RoundTemplate = { key: "legendary", name: "Legendary Status", tagline: "Deep cuts, dates and the stories behind the records.", difficulties: [3, 4], categories: null, multiplier: 1 };
const ENCORE: RoundTemplate = { key: "encore", name: "Encore", tagline: "One more round. Nobody's going home yet.", difficulties: [2, 3], categories: null, multiplier: 1, spread: true };
const FINAL_DROP: RoundTemplate = { key: "final", name: "The Final Drop", tagline: "Mixed categories, tough questions, double points.", difficulties: [2, 3, 4], categories: null, multiplier: 2, spread: true };
const QUICKFIRE: RoundTemplate = { key: "quickfire", name: "Quickfire", tagline: "One round, all the categories.", difficulties: [1, 2, 3], categories: null, multiplier: 1, spread: true };

export const STANDARD: RoundTemplate[] = [WARM_UP, UNDERGROUND, GENRES, LEGENDARY, FINAL_DROP];

// Difficulty override chosen by the host: "auto" keeps the standard ramp.
export type DifficultyMode = "auto" | "mixed" | "easy" | "medium" | "hard" | "expert";
export const DIFFICULTY_MODES: DifficultyMode[] = ["auto", "mixed", "easy", "medium", "hard", "expert"];
const OVERRIDE: Record<DifficultyMode, number[] | null> = { auto: null, mixed: [1, 2, 3, 4], easy: [1], medium: [2], hard: [3], expert: [4] };

export function planRounds(count: number, difficulty: DifficultyMode, finalMultiplier: number): RoundTemplate[] {
  const n = Math.max(1, Math.min(8, Math.round(count) || 5));
  let plan: RoundTemplate[];
  if (n === 1) plan = [QUICKFIRE];
  else {
    const body = [WARM_UP, UNDERGROUND, GENRES, LEGENDARY];
    const middle = n - 1 <= body.length ? body.slice(0, n - 1) : [...body, ...Array.from({ length: n - 1 - body.length }, (_, i) => ({ ...ENCORE, name: i ? `Encore ${i + 1}` : "Encore" }))];
    plan = [...middle, FINAL_DROP];
  }
  const o = OVERRIDE[difficulty] ?? null;
  return plan.map((t) => ({ ...t, difficulties: o ?? t.difficulties, multiplier: t.key === "final" ? Math.max(1, finalMultiplier) : t.multiplier }));
}
