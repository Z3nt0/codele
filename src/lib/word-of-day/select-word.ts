import type { WordEntry } from "./word-list";

export function selectNextWord(list: readonly WordEntry[], usedWords: ReadonlySet<string>): WordEntry | null {
  return list.find((entry) => !usedWords.has(entry.word)) ?? null;
}

export function findDefinition(list: readonly WordEntry[], word: string): string | null {
  return list.find((entry) => entry.word === word)?.definition ?? null;
}
