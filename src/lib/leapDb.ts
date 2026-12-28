import { supabase } from "./supabase";
import { normalizeAnswer } from "./leapScoring";

type SaveResult = { saved: boolean; error?: string };

export type LeapAnswerRpcCounts = {
  submissionCount: number;
  totalRoundSubmissions: number;
};

export async function submitLeapAnswerRpc(params: {
  puzzleDate: string;
  roundIndex: number;
  normalizedAnswer: string;
}): Promise<LeapAnswerRpcCounts | null> {
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("record_leap_submission", {
    p_puzzle_date: params.puzzleDate,
    p_round_index: params.roundIndex,
    p_normalized_answer: params.normalizedAnswer,
  });
  if (error) throw error;

  const row = Array.isArray(data) ? data[0] : data;
  const submissionCount = Number(row?.submission_count);
  const totalRoundSubmissions = Number(row?.total_round_submissions);
  if (
    !Number.isInteger(submissionCount) ||
    submissionCount < 0 ||
    !Number.isInteger(totalRoundSubmissions) ||
    totalRoundSubmissions < 0
  ) {
    throw new Error("The Leap answer-count RPC returned invalid counts.");
  }

  return { submissionCount, totalRoundSubmissions };
}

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
