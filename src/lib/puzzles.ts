import { supabase } from "./supabase";
import { localDateKey } from "./storage";

export type ArchiveGameId = "orbit" | "alibi" | "leap";
export type ArchiveDateEntry = { date: string; games: ArchiveGameId[] };

export type OrbitPuzzle = {
  regions: number[][];
};

export type Suspect = {
  id: string;
  name: string;
  role: string;
  witnessClue: string;
};

export type AlibiMystery = {
  title: string;
  sceneFacts: string[];
  suspects: Suspect[];
  culpritId: string;
};

export type LeapRound = {
  round_index: number;
  prompt: string;
  rarity_score: number;
};

export type PuzzleLoadResult<T> = {
  puzzle: T;
  fallbackNotice: string;
};

export const FALLBACK_ORBIT: OrbitPuzzle = {
  regions: Array.from({ length: 8 }, () => Array.from({ length: 8 }, (_, col) => col)),
};

export const FALLBACK_ALIBI: AlibiMystery = {
  title: "The Last Train from Bellweather",
  sceneFacts: [
    "The museum's east window was locked from the inside.",
    "The silver compass was taken between 8:10 and 8:25 p.m.",
    "A fresh smear of blue ink marked the empty display case.",
  ],
  suspects: [
    {
      id: "mara",
      name: "Mara Vale",
      role: "Museum conservator",
      witnessClue: "The stationmaster remembers Mara buying a ticket at 8:12.",
    },
    {
      id: "felix",
      name: "Felix Rook",
      role: "Night watchman",
      witnessClue: "A porter saw Felix carrying a dry umbrella through the rain.",
    },
    {
      id: "ines",
      name: "Ines Bell",
      role: "Antique dealer",
      witnessClue: "The print shop confirms Ines picked up blue ink at 7:50.",
    },
    {
      id: "tomas",
      name: "Tomas Grey",
      role: "Clockmaker",
      witnessClue: "A caller heard the museum clock strike while Tomas was on the line.",
    },
  ],
  culpritId: "ines",
};

export const FALLBACK_LEAP_ROUNDS: LeapRound[] = [
  { round_index: 0, prompt: "Name a mammal native to Africa.", rarity_score: 100 },
  { round_index: 1, prompt: "Name a bird that cannot fly.", rarity_score: 100 },
  { round_index: 2, prompt: "Name a fruit with seeds on the outside.", rarity_score: 100 },
  { round_index: 3, prompt: "Name a country in South America.", rarity_score: 100 },
  { round_index: 4, prompt: "Name a planet in our solar system.", rarity_score: 100 },
  { round_index: 5, prompt: "Name an animal that hibernates.", rarity_score: 100 },
  { round_index: 6, prompt: "Name a language spoken in Africa.", rarity_score: 100 },
];

export async function loadArchiveDates(): Promise<PuzzleLoadResult<ArchiveDateEntry[]>> {
  if (!supabase) {
    return fallbackResult([], "Archive dates are unavailable right now. Yesterday’s free taste is still available.");
  }

  const today = localDateKey();
  const [orbitResult, alibiResult, leapResult] = await Promise.all([
    supabase.from("daily_puzzles").select("puzzle_date").lt("puzzle_date", today)
      .order("puzzle_date", { ascending: false }).limit(365),
    supabase.from("daily_alibi_mysteries").select("puzzle_date").lt("puzzle_date", today)
      .order("puzzle_date", { ascending: false }).limit(365),
    supabase.from("daily_leap_puzzles").select("puzzle_date").lt("puzzle_date", today)
      .order("puzzle_date", { ascending: false }).limit(365),
  ]);
  const entries = new Map<string, Set<ArchiveGameId>>();
  const addDates = (rows: { puzzle_date: string }[] | null, game: ArchiveGameId) => {
    for (const row of rows ?? []) {
      const games = entries.get(row.puzzle_date) ?? new Set<ArchiveGameId>();
      games.add(game);
      entries.set(row.puzzle_date, games);
    }
  };
  addDates(orbitResult.data, "orbit");
  addDates(alibiResult.data, "alibi");
  addDates(leapResult.data, "leap");

  const errors = [
    { game: "Orbit", error: orbitResult.error },
    { game: "Alibi", error: alibiResult.error },
    { game: "Leap", error: leapResult.error },
  ].filter((entry) => entry.error !== null);
  errors.forEach(({ game, error }) => console.error(`Could not load ${game} archive dates.`, error));

  return {
    puzzle: Array.from(entries, ([date, games]) => ({ date, games: Array.from(games) }))
      .sort((a, b) => b.date.localeCompare(a.date)),
    fallbackNotice: errors.length ? "Some archive dates could not be loaded. Available dates are shown below." : "",
  };
}

export async function loadOrbitPuzzle(puzzleDate = localDateKey()): Promise<PuzzleLoadResult<OrbitPuzzle>> {
  const dateDescription = describePuzzleDate(puzzleDate, "Orbit");
  if (!supabase) {
    return fallbackResult(FALLBACK_ORBIT, `${dateDescription} data is unavailable. Playing the built-in puzzle instead.`);
  }
  try {
    const { data, error } = await supabase
      .from("daily_puzzles")
      .select("payload")
      .eq("puzzle_date", puzzleDate)
      .maybeSingle();
    if (error) {
      console.error(`Could not load ${dateDescription} puzzle; using the built-in puzzle.`, error);
      return fallbackResult(FALLBACK_ORBIT, `Could not load ${dateDescription} puzzle. Playing the built-in puzzle instead.`);
    }
    if (!data) return fallbackResult(FALLBACK_ORBIT, `${dateDescription} puzzle has not been seeded. Playing the built-in puzzle instead.`);
    if (!isOrbitPuzzle(data.payload)) {
      return fallbackResult(FALLBACK_ORBIT, `${dateDescription} puzzle data is incomplete. Playing the built-in puzzle instead.`);
    }
    return { puzzle: data.payload, fallbackNotice: "" };
  } catch (error) {
    console.error(`Could not load ${dateDescription} puzzle; using the built-in puzzle.`, error);
    return fallbackResult(FALLBACK_ORBIT, `Could not load ${dateDescription} puzzle. Playing the built-in puzzle instead.`);
  }
}

export async function loadAlibiMystery(puzzleDate = localDateKey()): Promise<PuzzleLoadResult<AlibiMystery>> {
  const dateDescription = describePuzzleDate(puzzleDate, "Alibi");
  if (!supabase) {
    return fallbackResult(FALLBACK_ALIBI, `${dateDescription} data is unavailable. Playing the built-in mystery instead.`);
  }
  try {
    const { data, error } = await supabase
      .from("daily_alibi_mysteries")
      .select("payload")
      .eq("puzzle_date", puzzleDate)
      .maybeSingle();
    if (error) {
      console.error(`Could not load ${dateDescription} mystery; using the built-in mystery.`, error);
      return fallbackResult(FALLBACK_ALIBI, `Could not load ${dateDescription} mystery. Playing the built-in mystery instead.`);
    }
    if (!data) return fallbackResult(FALLBACK_ALIBI, `${dateDescription} mystery has not been seeded. Playing the built-in mystery instead.`);
    if (!isAlibiMystery(data.payload)) {
      return fallbackResult(FALLBACK_ALIBI, `${dateDescription} mystery data is incomplete. Playing the built-in mystery instead.`);
    }
    return { puzzle: data.payload, fallbackNotice: "" };
  } catch (error) {
    console.error(`Could not load ${dateDescription} mystery; using the built-in mystery.`, error);
    return fallbackResult(FALLBACK_ALIBI, `Could not load ${dateDescription} mystery. Playing the built-in mystery instead.`);
  }
}

export async function loadLeapRounds(puzzleDate = localDateKey()): Promise<PuzzleLoadResult<LeapRound[]>> {
  const dateDescription = describePuzzleDate(puzzleDate, "Leap");
  if (!supabase) {
    return fallbackResult(FALLBACK_LEAP_ROUNDS, `${dateDescription} data is unavailable. Playing the built-in rounds instead.`);
  }
  try {
    const { data, error } = await supabase
      .from("daily_leap_puzzles")
      .select("round_index,prompt,rarity_score")
      .eq("puzzle_date", puzzleDate)
      .order("round_index");
    if (error) {
      console.error(`Could not load ${dateDescription} rounds; using the built-in rounds.`, error);
      return fallbackResult(FALLBACK_LEAP_ROUNDS, `Could not load ${dateDescription} rounds. Playing the built-in rounds instead.`);
    }
    if (!data || data.length === 0) {
      return fallbackResult(FALLBACK_LEAP_ROUNDS, `${dateDescription} rounds have not been seeded. Playing the built-in rounds instead.`);
    }
    if (!isLeapRounds(data) || data.length !== 7) {
      return fallbackResult(FALLBACK_LEAP_ROUNDS, `${dateDescription} round data is incomplete. Playing the built-in rounds instead.`);
    }
    return { puzzle: data, fallbackNotice: "" };
  } catch (error) {
    console.error(`Could not load ${dateDescription} rounds; using the built-in rounds.`, error);
    return fallbackResult(FALLBACK_LEAP_ROUNDS, `Could not load ${dateDescription} rounds. Playing the built-in rounds instead.`);
  }
}

function fallbackResult<T>(puzzle: T, fallbackNotice: string): PuzzleLoadResult<T> {
  return { puzzle, fallbackNotice };
}

function describePuzzleDate(puzzleDate: string, game: string): string {
  return puzzleDate === localDateKey() ? `Today's ${game}` : `The ${puzzleDate} ${game} archive`;
}

function isOrbitPuzzle(value: unknown): value is OrbitPuzzle {
  if (!value || typeof value !== "object") return false;
  const puzzle = value as Partial<OrbitPuzzle>;
  return Array.isArray(puzzle.regions) && puzzle.regions.length === 8 &&
    puzzle.regions.every((row) => Array.isArray(row) && row.length === 8 && row.every(Number.isInteger));
}

function isAlibiMystery(value: unknown): value is AlibiMystery {
  if (!value || typeof value !== "object") return false;
  const mystery = value as Partial<AlibiMystery>;
  return typeof mystery.title === "string" &&
    Array.isArray(mystery.sceneFacts) && mystery.sceneFacts.every((fact) => typeof fact === "string") &&
    Array.isArray(mystery.suspects) && mystery.suspects.length === 4 &&
    mystery.suspects.every((suspect) =>
      typeof suspect.id === "string" && typeof suspect.name === "string" &&
      typeof suspect.role === "string" && typeof suspect.witnessClue === "string") &&
    typeof mystery.culpritId === "string" &&
    mystery.suspects.some((suspect) => suspect.id === mystery.culpritId);
}

function isLeapRounds(value: unknown): value is LeapRound[] {
  return Array.isArray(value) && value.every((round, index) =>
    typeof round.round_index === "number" && round.round_index === index &&
    typeof round.prompt === "string" &&
    typeof round.rarity_score === "number");
}
