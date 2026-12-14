import type { CreateResult, NewWordOfDay, StoredWord, WordOfDayStore } from "./word-of-day-service.ts";

interface StoredRow extends StoredWord {
  readonly source: string;
}

export class FakeStore implements WordOfDayStore {
  readonly rows = new Map<string, StoredRow>();
  private nextId = 1;
  beforeCreate: (() => void) | null = null;
  beforeListUsedWords: (() => void) | null = null;

  insert(dayKey: string, entry: Partial<NewWordOfDay> & { word: string }): StoredRow {
    const row: StoredRow = {
      id: this.nextId++,
      word: entry.word,
      definition: entry.definition ?? null,
      hint: entry.hint ?? null,
      funFact: entry.funFact ?? null,
      source: entry.source ?? "test",
    };
    this.rows.set(dayKey, row);
    return row;
  }

  async findByDay(dayKey: string): Promise<StoredWord | null> {
    return this.rows.get(dayKey) ?? null;
  }

  async listUsedWords(): Promise<ReadonlySet<string>> {
    this.beforeListUsedWords?.();
    return new Set([...this.rows.values()].map((row) => row.word));
  }

  async create(dayKey: string, entry: NewWordOfDay): Promise<CreateResult> {
    this.beforeCreate?.();
    const taken = this.rows.has(dayKey) || [...this.rows.values()].some((row) => row.word === entry.word);
    if (taken) {
      return { kind: "conflict" };
    }
    return { kind: "created", row: this.insert(dayKey, entry) };
  }
}
