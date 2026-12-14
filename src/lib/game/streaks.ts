import { addDays } from "../word-of-day/day-key.ts";

export interface DayResult {
  readonly dayKey: string;
  readonly won: boolean;
  readonly guesses: number;
}

export interface ResultSummary {
  readonly played: number;
  readonly won: number;
  readonly currentStreak: number;
  readonly maxStreak: number;
}

function trailingWinRun(winningDays: ReadonlySet<string>, lastDay: string): number {
  let run = 0;
  for (let day = lastDay; winningDays.has(day); day = addDays(day, -1)) {
    run++;
  }
  return run;
}

export function summarizeResults(results: readonly DayResult[], todayKey: string): ResultSummary {
  const ordered = [...results].sort((a, b) => a.dayKey.localeCompare(b.dayKey));
  const winningDays = new Set(ordered.filter((result) => result.won).map((result) => result.dayKey));

  let maxStreak = 0;
  let run = 0;
  let previousWinDay: string | null = null;
  for (const result of ordered) {
    if (!result.won) {
      run = 0;
      previousWinDay = null;
      continue;
    }
    run = previousWinDay !== null && addDays(previousWinDay, 1) === result.dayKey ? run + 1 : 1;
    previousWinDay = result.dayKey;
    maxStreak = Math.max(maxStreak, run);
  }

  const yesterday = addDays(todayKey, -1);
  const currentStreak = winningDays.has(todayKey)
    ? trailingWinRun(winningDays, todayKey)
    : ordered.some((result) => result.dayKey === todayKey)
      ? 0
      : trailingWinRun(winningDays, yesterday);

  return { played: ordered.length, won: winningDays.size, currentStreak, maxStreak };
}
