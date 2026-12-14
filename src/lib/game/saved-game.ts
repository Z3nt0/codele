import { MAX_GUESSES, isDayKey, parseGameResult, type GameResult } from "./game-result.ts";

export const SAVED_BOARD_KEY = "codele:board";
export const PENDING_RESULT_KEY = "codele:pending-result";
const STORAGE_VERSION = 1;
const GUESS = /^[A-Z]{5}$/;

export interface SavedBoard {
  readonly date: string;
  readonly guesses: readonly string[];
}

export type GameStatus = "playing" | "won" | "lost";

export interface RestoredBoard {
  readonly guesses: readonly string[];
  readonly status: GameStatus;
}

export type ResultOwner = { readonly kind: "guest" } | { readonly kind: "account"; readonly userId: string };

export interface PendingResult {
  readonly result: GameResult;
  readonly owner: ResultOwner;
}

export type ResultDelivery =
  | { readonly kind: "saved" }
  | { readonly kind: "already-recorded" }
  | { readonly kind: "rejected" }
  | { readonly kind: "keep-pending" };

export type StorageAccess = () => Pick<Storage, "getItem" | "setItem" | "removeItem">;

const FRESH_BOARD: RestoredBoard = { guesses: [], status: "playing" };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGuessList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_GUESSES &&
    value.every((guess) => typeof guess === "string" && GUESS.test(guess))
  );
}

function parseBoard(input: unknown): SavedBoard | null {
  if (!isRecord(input) || input.version !== STORAGE_VERSION) return null;
  const { date, guesses } = input;
  return isDayKey(date) && isGuessList(guesses) ? { date, guesses } : null;
}

function parseOwner(input: unknown): ResultOwner | null {
  if (!isRecord(input)) return null;
  if (input.kind === "guest") return { kind: "guest" };
  if (input.kind === "account" && typeof input.userId === "string" && input.userId !== "") {
    return { kind: "account", userId: input.userId };
  }
  return null;
}

function parsePendingResult(input: unknown): PendingResult | null {
  if (!isRecord(input) || input.version !== STORAGE_VERSION) return null;
  const result = parseGameResult(input.result);
  const owner = parseOwner(input.owner);
  return result.kind === "valid" && owner ? { result: result.value, owner } : null;
}

function statusOf(guesses: readonly string[], word: string): GameStatus | null {
  const solvedAt = guesses.indexOf(word);
  if (solvedAt !== -1) return solvedAt === guesses.length - 1 ? "won" : null;
  return guesses.length === MAX_GUESSES ? "lost" : "playing";
}

function readJson(storage: StorageAccess, key: string): unknown {
  try {
    const raw = storage().getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeJson(storage: StorageAccess, key: string, value: object): void {
  try {
    storage().setItem(key, JSON.stringify({ version: STORAGE_VERSION, ...value }));
  } catch (error) {
    console.warn("Could not save game progress:", error);
  }
}

function sameOwner(a: ResultOwner, b: ResultOwner): boolean {
  if (a.kind === "guest" || b.kind === "guest") return a.kind === b.kind;
  return a.userId === b.userId;
}

function samePendingResult(a: PendingResult, b: PendingResult): boolean {
  return (
    a.result.date === b.result.date &&
    a.result.won === b.result.won &&
    a.result.guesses === b.result.guesses &&
    sameOwner(a.owner, b.owner)
  );
}

export function restoreBoard(saved: SavedBoard | null, todayKey: string, word: string): RestoredBoard {
  if (!saved || saved.date !== todayKey) return FRESH_BOARD;
  const status = statusOf(saved.guesses, word);
  return status ? { guesses: saved.guesses, status } : FRESH_BOARD;
}

export function finishedResult(board: SavedBoard, word: string): GameResult | null {
  const status = statusOf(board.guesses, word);
  if (status !== "won" && status !== "lost") return null;
  return { date: board.date, won: status === "won", guesses: board.guesses.length };
}

export function newerBoard(
  stored: SavedBoard | null,
  todayKey: string,
  word: string,
  submittedCount: number,
): RestoredBoard | null {
  const restored = restoreBoard(stored, todayKey, word);
  return restored.guesses.length > submittedCount ? restored : null;
}

export function readBoard(storage: StorageAccess): SavedBoard | null {
  return parseBoard(readJson(storage, SAVED_BOARD_KEY));
}

export function writeBoard(storage: StorageAccess, board: SavedBoard): void {
  writeJson(storage, SAVED_BOARD_KEY, board);
}

export function readPendingResult(storage: StorageAccess): PendingResult | null {
  return parsePendingResult(readJson(storage, PENDING_RESULT_KEY));
}

export function writePendingResult(storage: StorageAccess, pending: PendingResult): void {
  writeJson(storage, PENDING_RESULT_KEY, pending);
}

export function clearPendingResult(storage: StorageAccess, delivered: PendingResult): void {
  const stored = readPendingResult(storage);
  if (!stored || !samePendingResult(stored, delivered)) return;
  try {
    storage().removeItem(PENDING_RESULT_KEY);
  } catch (error) {
    console.warn("Could not clear saved game result:", error);
  }
}

export function canDeliver(pending: PendingResult, userId: string): boolean {
  return pending.owner.kind === "guest" || pending.owner.userId === userId;
}

export function resultDelivery(status: number): ResultDelivery {
  if (status >= 200 && status < 300) return { kind: "saved" };
  if (status === 409) return { kind: "already-recorded" };
  if (status === 401) return { kind: "keep-pending" };
  if (status >= 400 && status < 500) return { kind: "rejected" };
  return { kind: "keep-pending" };
}
