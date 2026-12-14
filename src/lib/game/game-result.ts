import { addDays, dayKeyToUtcDate } from "../word-of-day/day-key.ts";

export const MAX_GUESSES = 6;

export interface GameResult {
  readonly date: string;
  readonly won: boolean;
  readonly guesses: number;
}

export type GameResultParse = { readonly kind: "valid"; readonly value: GameResult } | { readonly kind: "invalid" };

export function isDayKey(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    dayKeyToUtcDate(value);
    return true;
  } catch {
    return false;
  }
}

export function parseGameResult(input: unknown): GameResultParse {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { kind: "invalid" };
  }
  const { date, won, guesses } = input as Record<string, unknown>;
  if (!isDayKey(date) || typeof won !== "boolean" || typeof guesses !== "number" || !Number.isInteger(guesses)) {
    return { kind: "invalid" };
  }
  if (guesses < 1 || guesses > MAX_GUESSES) {
    return { kind: "invalid" };
  }
  return { kind: "valid", value: { date, won, guesses } };
}

export function isRecordableDay(dayKey: string, todayKey: string): boolean {
  return dayKey === todayKey || dayKey === addDays(todayKey, -1);
}
