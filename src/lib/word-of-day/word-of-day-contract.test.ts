import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseWordOfDay } from "./word-of-day-contract.ts";

const VALID = { id: 7, word: "TOKEN", date: "2026-12-15", definition: "A credential.", hint: "Proof you are you.", funFact: null };

describe("parseWordOfDay", () => {
  it("accepts a complete response with nullable hint and fun fact", () => {
    assert.deepEqual(parseWordOfDay(VALID), VALID);
    assert.deepEqual(parseWordOfDay({ ...VALID, hint: null }), { ...VALID, hint: null });
  });

  it("rejects an error payload or a response missing the word", () => {
    assert.equal(parseWordOfDay({ error: "Could not load the word of the day." }), null);
    assert.equal(parseWordOfDay({ ...VALID, word: undefined }), null);
    assert.equal(parseWordOfDay("TOKEN"), null);
  });
});
