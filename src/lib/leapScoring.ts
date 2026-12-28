import { getLeapSuggestions, normalizeLeapAnswer, normalizeLeapText } from "./leapNormalize";

export function normalizeAnswer(value: string): string {
  return normalizeLeapAnswer(value);
}

const WRITING_SUGGESTIONS: Record<number, string[]> = {
  0: [
    "African wild dog", "Painted dog", "Painted wolf", "Cape hunting dog", "Aardvark", "Baboon", "Cheetah", "Elephant", "Giraffe",
    "Hippopotamus", "Lion", "Meerkat", "Rhinoceros", "Zebra",
  ],
  1: ["Cassowary", "Emu", "Kiwi", "Ostrich", "Penguin"],
  2: ["Apple", "Banana", "Blueberry", "Orange", "Raspberry", "Strawberry"],
  3: ["Argentina", "Bolivia", "Brazil", "Chile", "Colombia", "Ecuador", "Peru", "Uruguay"],
  4: ["Earth", "Jupiter", "Mars", "Mercury", "Neptune", "Saturn", "Uranus", "Venus"],
  5: ["Bat", "Bear", "Chipmunk", "Groundhog", "Hedgehog"],
  6: ["Amharic", "Arabic", "Hausa", "Oromo", "Somali", "Swahili", "Yoruba", "Zulu"],
};

export type LeapAnswerMatch = { normalizedAnswer: string; suggestion?: string };

export function getLeapCandidates(roundIndex: number): string[] {
  return [...(WRITING_SUGGESTIONS[roundIndex] ?? [])];
}

export function getLeapWritingSuggestions(roundIndex: number, value: string): string[] {
  const candidates = WRITING_SUGGESTIONS[roundIndex] ?? [];
  const normalized = normalizeAnswer(value);
  if (!normalized) return candidates.slice(0, 5);
  return getLeapSuggestions(value, candidates, 4).map((suggestion) => suggestion.label);
}

export function getLeapAnswerMatch(roundIndex: number, value: string): LeapAnswerMatch {
  const normalized = normalizeAnswer(value);
  const candidates = WRITING_SUGGESTIONS[roundIndex] ?? [];
  const bestSuggestion = getLeapSuggestions(value, candidates, 1)[0];
  const exact = candidates.find((candidate) => normalizeAnswer(candidate) === normalized);
  if (exact) {
    return {
      normalizedAnswer: normalized,
      ...(bestSuggestion?.matchedAlias ? { suggestion: bestSuggestion.label } : {}),
    };
  }

  const closest = candidates
    .map((candidate) => ({ candidate, normalizedCandidate: normalizeAnswer(candidate) }))
    .map((entry) => ({ ...entry, distance: editDistance(normalized, entry.normalizedCandidate) }))
    .sort((a, b) => a.distance - b.distance);
  const best = closest[0];
  if (best && normalized && best.distance <= maxTypoDistance(normalized)) {
    return {
      normalizedAnswer: best.normalizedCandidate,
      suggestion: best.candidate,
    };
  }

  const suggestionText = bestSuggestion?.matchedAlias ?? bestSuggestion?.label;
  const rawText = normalizeLeapText(value);
  if (
    bestSuggestion &&
    suggestionText &&
    rawText.length >= 4 &&
    bestSuggestion.score >= 0.75 &&
    editDistance(rawText, normalizeLeapText(suggestionText)) <= maxTypoDistance(rawText)
  ) {
    return { normalizedAnswer: bestSuggestion.canonical, suggestion: bestSuggestion.label };
  }

  return { normalizedAnswer: normalized };
}

export function calculateLeapScore(previousOccurrences: number, maxScore = 100): number {
  return Math.max(1, Math.round(maxScore / (Math.max(0, previousOccurrences) + 1)));
}

function maxTypoDistance(value: string): number {
  return value.length >= 12 ? 2 : 1;
}

function editDistance(first: string, second: string): number {
  const previous = Array.from({ length: second.length + 1 }, (_, index) => index);
  for (let firstIndex = 1; firstIndex <= first.length; firstIndex += 1) {
    const current = [firstIndex];
    for (let secondIndex = 1; secondIndex <= second.length; secondIndex += 1) {
      current[secondIndex] = Math.min(
        current[secondIndex - 1] + 1,
        previous[secondIndex] + 1,
        previous[secondIndex - 1] + (first[firstIndex - 1] === second[secondIndex - 1] ? 0 : 1),
      );
    }
    for (let index = 0; index <= second.length; index += 1) previous[index] = current[index];
  }
  return previous[second.length];
}
