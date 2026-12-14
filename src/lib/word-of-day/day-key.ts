const PUZZLE_TIME_ZONE = "Asia/Manila";
const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const puzzleDateFormatter = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", {
  timeZone: PUZZLE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function readPart(parts: Intl.DateTimeFormatPart[], type: "year" | "month" | "day"): string {
  const part = parts.find((candidate) => candidate.type === type);
  if (!part) {
    throw new RangeError(`Formatted date is missing its ${type} part.`);
  }
  return part.value;
}

export function manilaDayKey(instant: Date): string {
  const parts = puzzleDateFormatter.formatToParts(instant);
  return `${readPart(parts, "year")}-${readPart(parts, "month")}-${readPart(parts, "day")}`;
}

export function addDays(dayKey: string, days: number): string {
  const date = dayKeyToUtcDate(dayKey);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function dayKeyToUtcDate(dayKey: string): Date {
  const date = new Date(`${dayKey}T00:00:00.000Z`);
  if (!DAY_KEY_PATTERN.test(dayKey) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dayKey) {
    throw new RangeError(`Invalid day key: "${dayKey}".`);
  }
  return date;
}
