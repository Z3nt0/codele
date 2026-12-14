import { manilaDayKey } from "./day-key.ts";
import { findDefinition, selectNextWord } from "./select-word.ts";
import type { WordOfDay } from "./word-of-day-contract.ts";
import type { WordEntry } from "./word-list.ts";

const MAX_ASSIGNMENT_ATTEMPTS = 3;
const DEFINITION_UNAVAILABLE = "Definition not available.";
export const CURATED_SOURCE = "curated-list";

export interface StoredWord {
  readonly id: number;
  readonly word: string;
  readonly definition: string | null;
  readonly hint: string | null;
  readonly funFact: string | null;
}

export interface NewWordOfDay {
  readonly word: string;
  readonly definition: string;
  readonly hint: string | null;
  readonly funFact: string | null;
  readonly source: string;
}

export type CreateResult = { readonly kind: "created"; readonly row: StoredWord } | { readonly kind: "conflict" };

export interface WordOfDayStore {
  findByDay(dayKey: string): Promise<StoredWord | null>;
  listUsedWords(): Promise<ReadonlySet<string>>;
  create(dayKey: string, entry: NewWordOfDay): Promise<CreateResult>;
}

export class WordListExhaustedError extends Error {
  constructor(dayKey: string) {
    super(`Every curated word has been used; cannot assign a word for ${dayKey}.`);
    this.name = "WordListExhaustedError";
  }
}

export class WordAssignmentFailedError extends Error {
  constructor(dayKey: string) {
    super(`Could not assign a word for ${dayKey} after ${MAX_ASSIGNMENT_ATTEMPTS} attempts.`);
    this.name = "WordAssignmentFailedError";
  }
}

export async function getOrAssignWordOfDay(options: {
  now: Date;
  store: WordOfDayStore;
  list: readonly WordEntry[];
}): Promise<WordOfDay> {
  const { now, store, list } = options;
  const dayKey = manilaDayKey(now);

  const toWordOfDay = (row: StoredWord): WordOfDay => ({
    id: row.id,
    word: row.word,
    date: dayKey,
    definition: row.definition ?? findDefinition(list, row.word) ?? DEFINITION_UNAVAILABLE,
    hint: row.hint,
    funFact: row.funFact,
  });

  for (let attempt = 1; attempt <= MAX_ASSIGNMENT_ATTEMPTS; attempt++) {
    const existing = await store.findByDay(dayKey);
    if (existing) {
      return toWordOfDay(existing);
    }

    const next = selectNextWord(list, await store.listUsedWords());
    if (!next) {
      const winner = await store.findByDay(dayKey);
      if (winner) {
        return toWordOfDay(winner);
      }
      throw new WordListExhaustedError(dayKey);
    }

    const result = await store.create(dayKey, {
      word: next.word,
      definition: next.definition,
      hint: null,
      funFact: null,
      source: CURATED_SOURCE,
    });
    if (result.kind === "created") {
      return toWordOfDay(result.row);
    }
  }

  const winner = await store.findByDay(dayKey);
  if (winner) {
    return toWordOfDay(winner);
  }
  throw new WordAssignmentFailedError(dayKey);
}
