export interface WordOfDay {
  readonly id: number;
  readonly word: string;
  readonly date: string;
  readonly definition: string;
  readonly hint: string | null;
  readonly funFact: string | null;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

export function parseWordOfDay(value: unknown): WordOfDay | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "number" ||
    typeof record.word !== "string" ||
    typeof record.date !== "string" ||
    typeof record.definition !== "string" ||
    !isNullableString(record.hint) ||
    !isNullableString(record.funFact)
  ) {
    return null;
  }
  return {
    id: record.id,
    word: record.word,
    date: record.date,
    definition: record.definition,
    hint: record.hint,
    funFact: record.funFact,
  };
}
