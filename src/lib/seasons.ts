import { supabase } from "./supabase";
import { isDateKey } from "./storage";

export interface ActiveSeasonAndDrop {
  seasonLabel: string;
  dropType: string;
}

export type SeasonTier = "Newcomer" | "Regular" | "Dedicated" | "Champion" | "Legend";

interface SeasonDateRange {
  label: string;
  start_date: string;
  end_date: string;
}

export function getFallbackSeasonAndDrop(date: string): ActiveSeasonAndDrop {
  if (!isDateKey(date)) {
    return { seasonLabel: "Daily Season", dropType: "Daily" };
  }

  const [year, month] = date.split("-").map(Number);
  if (month === 12 || month <= 2) {
    return { seasonLabel: `Winter ${month === 12 ? year : year - 1}`, dropType: "Daily" };
  }
  if (month <= 5) return { seasonLabel: `Spring ${year}`, dropType: "Daily" };
  if (month <= 8) return { seasonLabel: `Summer ${year}`, dropType: "Daily" };
  return { seasonLabel: `Autumn ${year}`, dropType: "Daily" };
}

export async function getActiveSeasonAndDrop(date: string): Promise<ActiveSeasonAndDrop> {
  const fallback = getFallbackSeasonAndDrop(date);
  if (!supabase || !isDateKey(date)) return fallback;

  try {
    const { data: season, error: seasonError } = await supabase
      .from("seasons")
      .select("id,label")
      .lte("start_date", date)
      .gte("end_date", date)
      .order("start_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (seasonError) {
      console.warn("Could not load the active season; using deterministic season labels.", seasonError);
      return fallback;
    }
    if (!season) return fallback;

    const { data: drop, error: dropError } = await supabase
      .from("season_drops")
      .select("drop_type")
      .eq("season_id", season.id)
      .eq("drop_date", date)
      .maybeSingle();

    if (dropError) {
      console.warn("Could not load the active season drop; using its daily fallback.", dropError);
    }

    return {
      seasonLabel: season.label.trim() || fallback.seasonLabel,
      dropType: drop?.drop_type?.trim() || fallback.dropType,
    };
  } catch (error) {
    console.warn("Could not load season and drop metadata; using deterministic fallback labels.", error);
    return fallback;
  }
}

export function computeSeasonTier(activeDays: number): SeasonTier {
  const days = Number.isFinite(activeDays) ? Math.max(0, Math.floor(activeDays)) : 0;
  if (days >= 30) return "Legend";
  if (days >= 14) return "Champion";
  if (days >= 7) return "Dedicated";
  if (days >= 3) return "Regular";
  return "Newcomer";
}

export async function getSeasonLabelsForDates(dates: string[]): Promise<Record<string, string>> {
  const validDates = [...new Set(dates.filter(isDateKey))];
  const labels = Object.fromEntries(
    validDates.map((date) => [date, getFallbackSeasonAndDrop(date).seasonLabel]),
  );
  if (!supabase || validDates.length === 0) return labels;

  const earliestDate = validDates.reduce((earliest, date) => date < earliest ? date : earliest);
  const latestDate = validDates.reduce((latest, date) => date > latest ? date : latest);

  try {
    const { data, error } = await supabase
      .from("seasons")
      .select("label,start_date,end_date")
      .lte("start_date", latestDate)
      .gte("end_date", earliestDate)
      .order("start_date", { ascending: false });

    if (error) {
      console.warn("Could not load Archive season labels; using deterministic labels.", error);
      return labels;
    }

    for (const date of validDates) {
      const season = data?.find((row: SeasonDateRange) => row.start_date <= date && row.end_date >= date);
      if (season?.label.trim()) labels[date] = season.label.trim();
    }
  } catch (error) {
    console.warn("Could not load Archive season labels; using deterministic labels.", error);
  }

  return labels;
}
