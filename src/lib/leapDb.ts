import { supabase } from "./supabase";

type SaveResult = { saved: boolean; error?: string };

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
        submitted_answer: submittedAnswer,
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
