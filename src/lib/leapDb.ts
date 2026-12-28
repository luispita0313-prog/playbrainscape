import { supabase } from "./supabase";
import { normalizeAnswer } from "./leapScoring";

type SaveResult = { saved: boolean; error?: string };

export async function countLeapAnswerSubmissions(
  puzzleDate: string,
  roundIndex: number,
  normalizedAnswer: string,
): Promise<number | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("leap_submissions")
      .select("submitted_answer")
      .eq("puzzle_date", puzzleDate)
      .eq("round_index", roundIndex);
    if (error) {
      console.error("Could not read the Leap answer pool; using local rarity scoring.", error);
      return null;
    }
    return (data ?? []).filter((row) => normalizeAnswer(row.submitted_answer) === normalizedAnswer).length;
  } catch (error) {
    console.error("Could not read the Leap answer pool; using local rarity scoring.", error);
    return null;
  }
}

export async function submitLeapScore(
  puzzleDate: string,
  roundIndex: number,
  score: number,
  submittedAnswer: string,
): Promise<SaveResult> {
  if (!supabase) return { saved: false };
  try {
    const { error } = await supabase
      .from("leap_submissions")
      .insert({
        puzzle_date: puzzleDate,
        round_index: roundIndex,
        score,
        submitted_answer: normalizeAnswer(submittedAnswer),
      });
    if (error) {
      console.error("Could not sync the Leap submission to Supabase.", error);
      return { saved: false, error: "Could not sync this round to Supabase. Your local progress is still saved." };
    }
    return { saved: true };
  } catch (error) {
    console.error("Could not sync the Leap submission to Supabase.", error);
    return { saved: false, error: "Could not sync this round to Supabase. Your local progress is still saved." };
  }
}
