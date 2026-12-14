import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { dayKeyToUtcDate } from "@/lib/word-of-day/day-key";
import { boardResult, isRecordableDay, type DayBoard, type RecordedGame } from "./game-result";
import { summarizeResults, type DayResult, type ResultSummary } from "./streaks";

export type RecordOutcome =
  | { readonly kind: "saved"; readonly summary: ResultSummary }
  | { readonly kind: "day-closed" }
  | { readonly kind: "no-word" }
  | { readonly kind: "unfinished" }
  | { readonly kind: "duplicate" };

export interface PlayerProfile {
  readonly username: string;
  readonly displayName: string;
  readonly image: string | null;
  readonly joinedOn: string;
  readonly summary: ResultSummary;
  readonly results: readonly DayResult[];
}

function toDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function loadResults(client: Prisma.TransactionClient, userId: number): Promise<DayResult[]> {
  const games = await client.game.findMany({
    where: { userId, word: { isNot: null } },
    select: { won: true, guesses: true, word: { select: { date: true } } },
  });
  return games.flatMap((game) => (game.word ? [{ dayKey: toDayKey(game.word.date), won: game.won, guesses: game.guesses }] : []));
}

export async function recordGameResult(userId: number, board: DayBoard, todayKey: string): Promise<RecordOutcome> {
  if (!isRecordableDay(board.date, todayKey)) {
    return { kind: "day-closed" };
  }
  const word = await prisma.wordOfDay.findUnique({
    where: { date: dayKeyToUtcDate(board.date) },
    select: { id: true, word: true },
  });
  if (!word) {
    return { kind: "no-word" };
  }
  const result = boardResult(board, word.word.toUpperCase());
  if (!result) {
    return { kind: "unfinished" };
  }
  try {
    const summary = await prisma.$transaction(async (tx) => {
      await tx.game.create({
        data: { userId, wordId: word.id, guesses: result.guesses, won: result.won, guessWords: [...board.guesses] },
      });
      const next = summarizeResults(await loadResults(tx, userId), todayKey);
      await tx.user.update({
        where: { id: userId },
        data: { gamesPlayed: next.played, gamesWon: next.won, currentStreak: next.currentStreak, maxStreak: next.maxStreak },
      });
      return next;
    });
    return { kind: "saved", summary };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { kind: "duplicate" };
    }
    throw error;
  }
}

export async function getRecordedGame(userId: number, dayKey: string): Promise<RecordedGame | null> {
  const game = await prisma.game.findFirst({
    where: { userId, word: { date: dayKeyToUtcDate(dayKey) } },
    select: { won: true, guesses: true, guessWords: true },
  });
  if (!game) {
    return null;
  }
  return { result: { date: dayKey, won: game.won, guesses: game.guesses }, words: game.guessWords };
}

export async function getPlayerProfile(username: string, todayKey: string): Promise<PlayerProfile | null> {
  const user = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    select: { id: true, username: true, displayUsername: true, image: true, createdAt: true },
  });
  if (!user) {
    return null;
  }
  const results = await loadResults(prisma, user.id);
  return {
    username: user.username,
    displayName: user.displayUsername ?? user.username,
    image: user.image,
    joinedOn: toDayKey(user.createdAt),
    summary: summarizeResults(results, todayKey),
    results,
  };
}
