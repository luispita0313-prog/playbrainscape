export interface LeapSuggestion {
  canonical: string;
  label: string;
  score: number;
  matchedAlias?: string;
}

const DEFAULT_ALIASES: Record<string, string[]> = {
  "african wild dog": ["painted dog", "cape hunting dog", "lycaon pictus", "african painted dog", "painted wolf", "african hunting dog"],
  "new york city": ["nyc", "new york", "big apple"],
  "lord of the rings": ["lotr", "the lord of the rings"],
  football: ["soccer"],
  ostrich: ["common ostrich"],
};

const ALIAS_TO_CANONICAL = new Map(
  Object.entries(DEFAULT_ALIASES).flatMap(([canonical, aliases]) =>
    [canonical, ...aliases].map((alias) => [normalizeText(alias), canonical] as const)
  )
);

function stripDiacritics(input: string): string {
  return input.normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

function normalizeText(input: string): string {
  return stripDiacritics(input)
    .toLocaleLowerCase("en")
    .replace(/^(the|a|an)\s+/i, "")
    .replace(/[^\p{Letter}\p{Number}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeLeapText(raw: string): string {
  return normalizeText(raw);
}

export function normalizeLeapAnswer(raw: string): string {
  const cleaned = normalizeLeapText(raw);
  return ALIAS_TO_CANONICAL.get(cleaned) ?? cleaned;
}

function similarity(first: string, second: string): number {
  if (!first || !second) return 0;
  if (first === second) return 1;
  if (first.startsWith(second) || second.startsWith(first)) return 0.85;

  const previous = Array.from({ length: second.length + 1 }, (_, index) => index);
  for (let firstIndex = 1; firstIndex <= first.length; firstIndex += 1) {
    const current = [firstIndex];
    for (let secondIndex = 1; secondIndex <= second.length; secondIndex += 1) {
      current[secondIndex] = Math.min(
        current[secondIndex - 1] + 1,
        previous[secondIndex] + 1,
        previous[secondIndex - 1] + (first[firstIndex - 1] === second[secondIndex - 1] ? 0 : 1)
      );
    }
    for (let index = 0; index <= second.length; index += 1) previous[index] = current[index];
  }
  const distance = previous[second.length];
  return Math.max(0, 1 - distance / Math.max(first.length, second.length));
}

export function getLeapSuggestions(rawInput: string, candidates: string[], limit = 4): LeapSuggestion[] {
  const input = normalizeText(rawInput);
  if (input.length < 2) return [];

  const scored = new Map<string, LeapSuggestion>();
  for (const candidate of candidates) {
    const canonical = normalizeLeapAnswer(candidate);
    const canonicalText = normalizeText(canonical);
    const candidateText = normalizeText(candidate);
    let bestScore = similarity(input, candidateText);
    let matchedAlias = candidateText !== canonicalText ? candidate : undefined;

    for (const alias of DEFAULT_ALIASES[canonical] ?? []) {
      const score = similarity(input, normalizeText(alias));
      if (score > bestScore) {
        bestScore = score;
        matchedAlias = alias;
      }
    }

    if (bestScore < 0.55) continue;
    const suggestion: LeapSuggestion = { canonical, label: candidate, score: bestScore, matchedAlias };
    const previous = scored.get(canonical);
    if (!previous || suggestion.score > previous.score) scored.set(canonical, suggestion);
  }

  return Array.from(scored.values())
    .sort((first, second) => second.score - first.score || first.label.localeCompare(second.label))
    .slice(0, Math.max(0, limit));
}
