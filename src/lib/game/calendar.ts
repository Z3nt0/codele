import { addDays, dayKeyToUtcDate } from "../word-of-day/day-key.ts";
import type { DayResult } from "./streaks.ts";

export type CalendarCell =
  | { readonly dayKey: string; readonly kind: "future" }
  | { readonly dayKey: string; readonly kind: "empty" }
  | { readonly dayKey: string; readonly kind: "won"; readonly guesses: number }
  | { readonly dayKey: string; readonly kind: "lost"; readonly guesses: number };

export interface MonthLabel {
  readonly weekIndex: number;
  readonly label: string;
}

export interface Calendar {
  readonly weeks: readonly (readonly CalendarCell[])[];
  readonly monthLabels: readonly MonthLabel[];
}

export type Intensity = 1 | 2 | 3;

const DAYS_PER_WEEK = 7;
const monthFormatter = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

export function intensityFor(guesses: number): Intensity {
  if (guesses <= 2) return 3;
  if (guesses <= 4) return 2;
  return 1;
}

function cellFor(dayKey: string, todayKey: string, result: DayResult | undefined): CalendarCell {
  if (dayKey > todayKey) return { dayKey, kind: "future" };
  if (!result) return { dayKey, kind: "empty" };
  return { dayKey, kind: result.won ? "won" : "lost", guesses: result.guesses };
}

export function buildCalendar(results: readonly DayResult[], todayKey: string, weekCount: number): Calendar {
  const byDay = new Map(results.map((result) => [result.dayKey, result]));
  const currentWeekStart = addDays(todayKey, -dayKeyToUtcDate(todayKey).getUTCDay());
  const firstWeekStart = addDays(currentWeekStart, -(weekCount - 1) * DAYS_PER_WEEK);

  const weeks: CalendarCell[][] = [];
  const monthLabels: MonthLabel[] = [];
  for (let weekIndex = 0; weekIndex < weekCount; weekIndex++) {
    const weekStart = addDays(firstWeekStart, weekIndex * DAYS_PER_WEEK);
    weeks.push(
      Array.from({ length: DAYS_PER_WEEK }, (_, dayIndex) => {
        const dayKey = addDays(weekStart, dayIndex);
        return cellFor(dayKey, todayKey, byDay.get(dayKey));
      }),
    );
    const previousWeekStart = addDays(weekStart, -DAYS_PER_WEEK);
    if (weekIndex === 0 || weekStart.slice(5, 7) !== previousWeekStart.slice(5, 7)) {
      monthLabels.push({ weekIndex, label: monthFormatter.format(dayKeyToUtcDate(weekStart)) });
    }
  }
  return { weeks, monthLabels };
}
