import { localDateKey } from "./storage";

export interface StyleSignature {
  label: string;
  tagline: string;
  orbitSeconds: number;
  orbitUndos: number;
  alibiWrongAccusations: number;
  leapAverageRarity: number;
}

const SIGNATURES = {
  rarefinder: {
    label: "Rarefinder",
    tagline: "You leap toward answers few others find.",
  },
  curious: {
    label: "Curious Detective",
    tagline: "You follow every clue before calling the case.",
  },
  deliberate: {
    label: "Deliberate Astronomer",
    tagline: "You test the pattern until every star finds its place.",
  },
  swift: {
    label: "Swift Architect",
    tagline: "You spot the pattern and place each star with confidence.",
  },
  steady: {
    label: "Steady Strategist",
    tagline: "You find your line, then trust the next move.",
  },
} as const;

function readLocalValue<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch (error) {
    console.warn(`Could not read style-signature data for "${key}".`, error);
    return fallback;
  }
}

function nonNegativeNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function computeStyleSignature(date = localDateKey()): StyleSignature {
  const orbitSeconds = nonNegativeNumber(
    readLocalValue<unknown>(`playbrainscape-orbit-seconds-${date}`, 0)
  );
  const orbitUndos = nonNegativeNumber(
    readLocalValue<unknown>(`playbrainscape-orbit-undos-${date}`, 0)
  );
  const alibiValue = readLocalValue<unknown>(
    `playbrainscape-alibi-case-${date}`,
    {}
  );
  const leapValue = readLocalValue<unknown>(
    `playbrainscape-leap-run-${date}`,
    {}
  );
  const alibi = isRecord(alibiValue) ? alibiValue : {};
  const leap = isRecord(leapValue) ? leapValue : {};
  const rarities = Array.isArray(leap.rarities)
    ? leap.rarities.filter((value): value is number =>
      typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1)
    : [];
  const leapAverageRarity = rarities.length
    ? rarities.reduce((total, value) => total + value, 0) / rarities.length
    : 0;
  const alibiWrongAccusations = nonNegativeNumber(alibi.wrongAccusations);

  const style = leapAverageRarity >= 0.75
    ? SIGNATURES.rarefinder
    : alibiWrongAccusations >= 2
      ? SIGNATURES.curious
      : orbitUndos >= 3
        ? SIGNATURES.deliberate
        : orbitSeconds > 0 && orbitSeconds <= 180 && orbitUndos <= 1
          ? SIGNATURES.swift
          : SIGNATURES.steady;

  return {
    ...style,
    orbitSeconds,
    orbitUndos,
    alibiWrongAccusations,
    leapAverageRarity,
  };
}

export function formatStyleSignatureText(signature: Pick<StyleSignature, "label" | "tagline">): string {
  return `Style Signature: ${signature.label} — ${signature.tagline}`;
}
