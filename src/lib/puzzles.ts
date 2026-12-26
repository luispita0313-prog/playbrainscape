import { supabase } from "./supabase";
import { localDateKey } from "./storage";

export type OrbitPuzzle = {
  regions: number[][];
  solution: number[];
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
  answer: string;
  rarity_score: number;
};

export const FALLBACK_ORBIT: OrbitPuzzle = {
  regions: Array.from({ length: 8 }, () => Array.from({ length: 8 }, (_, col) => col)),
  solution: [0, 4, 7, 5, 2, 6, 1, 3],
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
  { round_index: 0, prompt: "Name the only planet that rotates clockwise.", answer: "Venus", rarity_score: 100 },
  { round_index: 1, prompt: "What is the smallest prime number?", answer: "Two", rarity_score: 90 },
  { round_index: 2, prompt: "Which element has the chemical symbol Fe?", answer: "Iron", rarity_score: 80 },
  { round_index: 3, prompt: "What is the capital city of Iceland?", answer: "Reykjavik", rarity_score: 70 },
  { round_index: 4, prompt: "Which mammal is capable of true flight?", answer: "Bat", rarity_score: 60 },
  { round_index: 5, prompt: "What is the name for a word that reads the same backward?", answer: "Palindrome", rarity_score: 50 },
  { round_index: 6, prompt: "Which ocean is the smallest by area?", answer: "Arctic Ocean", rarity_score: 40 },
];

export async function loadOrbitPuzzle(): Promise<OrbitPuzzle> {
  if (!supabase) return FALLBACK_ORBIT;
  try {
    const { data, error } = await supabase
      .from("daily_puzzles")
      .select("payload")
      .eq("puzzle_date", localDateKey())
      .maybeSingle();
    if (error) {
      console.error("Could not load today's Orbit puzzle; using the built-in puzzle.", error);
      return FALLBACK_ORBIT;
    }
    return isOrbitPuzzle(data?.payload) ? data.payload : FALLBACK_ORBIT;
  } catch (error) {
    console.error("Could not load today's Orbit puzzle; using the built-in puzzle.", error);
    return FALLBACK_ORBIT;
  }
}

export async function loadAlibiMystery(): Promise<AlibiMystery> {
  if (!supabase) return FALLBACK_ALIBI;
  try {
    const { data, error } = await supabase
      .from("daily_alibi_mysteries")
      .select("payload")
      .eq("puzzle_date", localDateKey())
      .maybeSingle();
    if (error) {
      console.error("Could not load today's Alibi mystery; using the built-in mystery.", error);
      return FALLBACK_ALIBI;
    }
    return isAlibiMystery(data?.payload) ? data.payload : FALLBACK_ALIBI;
  } catch (error) {
    console.error("Could not load today's Alibi mystery; using the built-in mystery.", error);
    return FALLBACK_ALIBI;
  }
}

export async function loadLeapRounds(): Promise<LeapRound[]> {
  if (!supabase) return FALLBACK_LEAP_ROUNDS;
  try {
    const { data, error } = await supabase
      .from("daily_leap_puzzles")
      .select("round_index,prompt,answer,rarity_score")
      .eq("puzzle_date", localDateKey())
      .order("round_index");
    if (error) {
      console.error("Could not load today's Leap rounds; using the built-in rounds.", error);
      return FALLBACK_LEAP_ROUNDS;
    }
    if (!isLeapRounds(data) || data.length !== 7) return FALLBACK_LEAP_ROUNDS;
    return data;
  } catch (error) {
    console.error("Could not load today's Leap rounds; using the built-in rounds.", error);
    return FALLBACK_LEAP_ROUNDS;
  }
}

function isOrbitPuzzle(value: unknown): value is OrbitPuzzle {
  if (!value || typeof value !== "object") return false;
  const puzzle = value as Partial<OrbitPuzzle>;
  return Array.isArray(puzzle.regions) && puzzle.regions.length === 8 &&
    puzzle.regions.every((row) => Array.isArray(row) && row.length === 8 && row.every(Number.isInteger)) &&
    Array.isArray(puzzle.solution) && puzzle.solution.length === 8 &&
    puzzle.solution.every((col) => Number.isInteger(col) && col >= 0 && col < 8);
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
    typeof round.prompt === "string" && typeof round.answer === "string" &&
    typeof round.rarity_score === "number");
}
