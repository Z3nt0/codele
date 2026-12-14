import { addDays, dayKeyToUtcDate } from "../word-of-day/day-key.ts";

export const MAX_GUESSES = 6;
const GUESS = /^[A-Z]{5}$/;

export type GameStatus = "playing" | "won" | "lost";

export interface DayBoard {
  readonly date: string;
  readonly guesses: readonly string[];
}

export interface GameResult {
  readonly date: string;
  readonly won: boolean;
  readonly guesses: number;
}

export interface RecordedGame {
  readonly result: GameResult;
  readonly words: readonly string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isDayKey(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    dayKeyToUtcDate(value);
    return true;
  } catch {
    return false;
  }
}

export function isGuessList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_GUESSES &&
    value.every((guess) => typeof guess === "string" && GUESS.test(guess))
  );
}

export function parseDayBoard(input: unknown): DayBoard | null {
  if (!isRecord(input)) return null;
  const { date, guesses } = input;
  return isDayKey(date) && isGuessList(guesses) ? { date, guesses } : null;
}

export function boardStatus(guesses: readonly string[], word: string): GameStatus | null {
  const solvedAt = guesses.indexOf(word);
  if (solvedAt !== -1) return solvedAt === guesses.length - 1 ? "won" : null;
  return guesses.length === MAX_GUESSES ? "lost" : "playing";
}

export function boardResult(board: DayBoard, word: string): GameResult | null {
  const status = boardStatus(board.guesses, word);
  if (status !== "won" && status !== "lost") return null;
  return { date: board.date, won: status === "won", guesses: board.guesses.length };
}

export function parseRecordedGame(input: unknown): RecordedGame | null {
  if (!isRecord(input) || !isRecord(input.result)) return null;
  const { date, won, guesses } = input.result;
  const { words } = input;
  if (!isDayKey(date) || typeof won !== "boolean" || typeof guesses !== "number" || !Number.isInteger(guesses)) {
    return null;
  }
  if (guesses < 1 || guesses > MAX_GUESSES || !isGuessList(words)) return null;
  if (words.length !== 0 && words.length !== guesses) return null;
  return { result: { date, won, guesses }, words };
}

export function isRecordableDay(dayKey: string, todayKey: string): boolean {
  return dayKey === todayKey || dayKey === addDays(todayKey, -1);
}
