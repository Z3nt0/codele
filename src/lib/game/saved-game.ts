import {
  boardStatus,
  parseDayBoard,
  type DayBoard,
  type GameStatus,
  type RecordedGame,
} from "./game-result.ts";

export const SAVED_BOARD_KEY = "codele:board";
export const PENDING_RESULT_KEY = "codele:pending-result";
const BOARD_VERSION = 1;
const PENDING_VERSION = 2;
const LEGACY_PENDING_VERSION = 1;

export interface RestoredBoard {
  readonly guesses: readonly string[];
  readonly status: GameStatus;
  readonly guessCount: number;
}

export type ResultOwner = { readonly kind: "guest" } | { readonly kind: "account"; readonly userId: string };

export interface PendingResult {
  readonly board: DayBoard;
  readonly owner: ResultOwner;
}

export type ResultDelivery =
  | { readonly kind: "saved" }
  | { readonly kind: "already-recorded" }
  | { readonly kind: "rejected" }
  | { readonly kind: "keep-pending" };

export type StorageAccess = () => Pick<Storage, "getItem" | "setItem" | "removeItem">;

const FRESH_BOARD: RestoredBoard = { guesses: [], status: "playing", guessCount: 0 };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseBoard(input: unknown): DayBoard | null {
  return isRecord(input) && input.version === BOARD_VERSION ? parseDayBoard(input) : null;
}

function parseOwner(input: unknown): ResultOwner | null {
  if (!isRecord(input)) return null;
  if (input.kind === "guest") return { kind: "guest" };
  if (input.kind === "account" && typeof input.userId === "string" && input.userId !== "") {
    return { kind: "account", userId: input.userId };
  }
  return null;
}

function legacyPendingBoard(result: unknown, saved: DayBoard | null): DayBoard | null {
  if (!isRecord(result) || !saved) return null;
  return result.date === saved.date && result.guesses === saved.guesses.length ? saved : null;
}

function parsePendingResult(input: unknown, saved: DayBoard | null): PendingResult | null {
  if (!isRecord(input)) return null;
  const owner = parseOwner(input.owner);
  if (!owner) return null;
  const board =
    input.version === PENDING_VERSION
      ? parseDayBoard(input.board)
      : input.version === LEGACY_PENDING_VERSION
        ? legacyPendingBoard(input.result, saved)
        : null;
  return board ? { board, owner } : null;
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
    storage().setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn("Could not save game progress:", error);
  }
}

function sameOwner(a: ResultOwner, b: ResultOwner): boolean {
  if (a.kind === "guest" || b.kind === "guest") return a.kind === b.kind;
  return a.userId === b.userId;
}

function sameBoard(a: DayBoard, b: DayBoard): boolean {
  return a.date === b.date && a.guesses.length === b.guesses.length && a.guesses.every((guess, i) => guess === b.guesses[i]);
}

function samePendingResult(a: PendingResult, b: PendingResult): boolean {
  return sameBoard(a.board, b.board) && sameOwner(a.owner, b.owner);
}

export function restoreBoard(saved: DayBoard | null, todayKey: string, word: string): RestoredBoard {
  if (!saved || saved.date !== todayKey) return FRESH_BOARD;
  const status = boardStatus(saved.guesses, word);
  return status ? { guesses: saved.guesses, status, guessCount: saved.guesses.length } : FRESH_BOARD;
}

export function restoreAccountGame(
  local: RestoredBoard,
  recorded: RecordedGame | null,
  todayKey: string,
  word: string,
): RestoredBoard {
  if (!recorded || recorded.result.date !== todayKey) return local;
  const fromWords = restoreBoard({ date: todayKey, guesses: recorded.words }, todayKey, word);
  if (fromWords.status !== "playing") return fromWords;
  if (local.status !== "playing") return local;
  return { guesses: [], status: recorded.result.won ? "won" : "lost", guessCount: recorded.result.guesses };
}

export function newerBoard(
  stored: DayBoard | null,
  todayKey: string,
  word: string,
  submittedCount: number,
): RestoredBoard | null {
  const restored = restoreBoard(stored, todayKey, word);
  return restored.guesses.length > submittedCount ? restored : null;
}

export function readBoard(storage: StorageAccess): DayBoard | null {
  return parseBoard(readJson(storage, SAVED_BOARD_KEY));
}

export function writeBoard(storage: StorageAccess, board: DayBoard): void {
  writeJson(storage, SAVED_BOARD_KEY, { version: BOARD_VERSION, ...board });
}

export function readPendingResult(storage: StorageAccess): PendingResult | null {
  return parsePendingResult(readJson(storage, PENDING_RESULT_KEY), readBoard(storage));
}

export function writePendingResult(storage: StorageAccess, pending: PendingResult): void {
  writeJson(storage, PENDING_RESULT_KEY, { version: PENDING_VERSION, ...pending });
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
