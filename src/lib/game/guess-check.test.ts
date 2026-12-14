import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ALLOWED_GUESSES, checkGuess } from "./guess-check.ts";
import { WORD_LIST } from "../word-of-day/word-list.ts";

describe("checkGuess", () => {
  it("reports a guess shorter than the answer as too short", () => {
    assert.equal(checkGuess("CRAN", "CODER"), "too-short");
    assert.equal(checkGuess("", "CODER"), "too-short");
  });

  it("accepts a dictionary word that is not the answer", () => {
    assert.equal(checkGuess("CRANE", "CODER"), "accepted");
  });

  it("rejects a string that is not a word", () => {
    assert.equal(checkGuess("XQZVT", "CODER"), "not-in-word-list");
    assert.equal(checkGuess("AAAAA", "CODER"), "not-in-word-list");
  });

  it("accepts the answer even when it is missing from the allowed list", () => {
    assert.equal(checkGuess("REGEX", "REGEX", new Set()), "accepted");
  });

  it("rejects a word missing from the given allowed list", () => {
    assert.equal(checkGuess("CRANE", "CODER", new Set()), "not-in-word-list");
  });
});

describe("ALLOWED_GUESSES", () => {
  it("contains only five uppercase ASCII letters per word", () => {
    const invalid = [...ALLOWED_GUESSES].filter((word) => !/^[A-Z]{5}$/.test(word));
    assert.deepEqual(invalid, []);
  });

  it("holds the full five-letter dictionary", () => {
    assert.ok(ALLOWED_GUESSES.size > 8_000, `only ${ALLOWED_GUESSES.size} words`);
  });

  it("includes every word in the curated fallback list", () => {
    const missing = WORD_LIST.map((entry) => entry.word).filter((word) => !ALLOWED_GUESSES.has(word));
    assert.deepEqual(missing, []);
  });
});
