import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { WORD_LIST } from "./word-list.ts";

describe("WORD_LIST", () => {
  it("contains only five uppercase ASCII letters per word", () => {
    const invalid = WORD_LIST.filter((entry) => !/^[A-Z]{5}$/.test(entry.word));
    assert.deepEqual(invalid, []);
  });

  it("has no duplicate words", () => {
    const seen = new Set<string>();
    const duplicates = WORD_LIST.filter((entry) => seen.size === seen.add(entry.word).size);
    assert.deepEqual(duplicates, []);
  });

  it("gives every word a non-empty definition", () => {
    const missing = WORD_LIST.filter((entry) => entry.definition.trim().length === 0);
    assert.deepEqual(missing, []);
  });

  it("holds enough words for at least 150 days", () => {
    assert.ok(WORD_LIST.length >= 150, `only ${WORD_LIST.length} words`);
  });
});
