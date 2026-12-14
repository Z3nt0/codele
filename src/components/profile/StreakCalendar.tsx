"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { buildCalendar, intensityFor, type CalendarCell } from "@/lib/game/calendar";
import type { DayResult } from "@/lib/game/streaks";
import { cn } from "@/lib/utils";

const WEEKS_SHOWN = 53;
const WEEKDAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""] as const;

const dayFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const WIN_CLASSES = { 1: "bg-correct/40", 2: "bg-correct/70", 3: "bg-correct" } as const;

function formatDay(dayKey: string): string {
  return dayFormatter.format(new Date(`${dayKey}T00:00:00Z`));
}

function describeCell(cell: CalendarCell): string {
  switch (cell.kind) {
    case "won":
      return `${formatDay(cell.dayKey)}: solved in ${cell.guesses} ${cell.guesses === 1 ? "guess" : "guesses"}`;
    case "lost":
      return `${formatDay(cell.dayKey)}: not solved`;
    case "empty":
      return `${formatDay(cell.dayKey)}: not played`;
    case "future":
      return "";
    default: {
      const unhandled: never = cell;
      return unhandled;
    }
  }
}

function cellClass(cell: CalendarCell): string {
  switch (cell.kind) {
    case "won":
      return WIN_CLASSES[intensityFor(cell.guesses)];
    case "lost":
      return "bg-tile-border-filled";
    case "empty":
      return "bg-secondary";
    case "future":
      return "bg-transparent";
    default: {
      const unhandled: never = cell;
      return unhandled;
    }
  }
}

function Swatch({ className }: { className: string }) {
  return <span aria-hidden className={cn("size-2.5 rounded-[3px]", className)} />;
}

type StreakCalendarProps = {
  results: readonly DayResult[];
  todayKey: string;
  summary: string;
};

export function StreakCalendar({ results, todayKey, summary }: StreakCalendarProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const calendar = buildCalendar(results, todayKey, WEEKS_SHOWN);
  const labelByWeek = new Map(calendar.monthLabels.map((label) => [label.weekIndex, label.label]));

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller) {
      scroller.scrollLeft = scroller.scrollWidth;
    }
  }, []);

  return (
    <figure className="grid gap-4">
      <figcaption className="text-sm text-muted-foreground">{summary}</figcaption>
      <div ref={scrollerRef} className="overflow-x-auto pb-1" aria-hidden>
        <div className="flex w-max gap-1 p-0.5">
          <div className="mr-1 flex flex-col gap-1 pt-5 text-[10px] leading-2.5 text-muted-foreground">
            {WEEKDAY_LABELS.map((label, index) => (
              <span key={index} className="h-2.5">
                {label}
              </span>
            ))}
          </div>
          {calendar.weeks.map((week, weekIndex) => (
            <motion.div
              key={week[0].dayKey}
              className="flex flex-col gap-1"
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1], delay: weekIndex * 0.012 }}
            >
              <span className="h-4 w-2.5 overflow-visible text-[10px] whitespace-nowrap text-muted-foreground">
                {labelByWeek.get(weekIndex) ?? ""}
              </span>
              {week.map((cell) => (
                <span
                  key={cell.dayKey}
                  title={describeCell(cell) || undefined}
                  className={cn(
                    "size-2.5 rounded-[3px]",
                    cellClass(cell),
                    cell.dayKey === todayKey && "ring-1 ring-foreground/60 ring-offset-1 ring-offset-card",
                  )}
                />
              ))}
            </motion.div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Swatch className="bg-tile-border-filled" />
          Not solved
          <Swatch className="ml-3 bg-secondary" />
          Not played
        </span>
        <span className="flex items-center gap-1">
          Solved in 5–6
          <Swatch className="ml-1 bg-correct/40" />
          <Swatch className="bg-correct/70" />
          <Swatch className="mr-1 bg-correct" />
          1–2 guesses
        </span>
      </div>
    </figure>
  );
}
