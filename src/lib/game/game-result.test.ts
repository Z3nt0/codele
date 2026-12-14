import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isRecordableDay, parseGameResult } from "./game-result.ts";

const DATE = "2026-12-15";

describe("parseGameResult", () => {
  it("accepts a win or loss with 1-6 guesses for a puzzle date", () => {
    assert.deepEqual(parseGameResult({ date: DATE, won: true, guesses: 3 }), {
      kind: "valid",
      value: { date: DATE, won: true, guesses: 3 },
    });
    assert.deepEqual(parseGameResult({ date: DATE, won: false, guesses: 6 }), {
      kind: "valid",
      value: { date: DATE, won: false, guesses: 6 },
    });
  });

  it("ignores a client-supplied userId", () => {
    const result = parseGameResult({ userId: 42, date: DATE, won: true, guesses: 2 });
    assert.deepEqual(result, { kind: "valid", value: { date: DATE, won: true, guesses: 2 } });
  });

  it("rejects guess counts outside 1-6 or that are not integers", () => {
    for (const guesses of [0, 7, 2.5, "3", null, undefined]) {
      assert.equal(parseGameResult({ date: DATE, won: true, guesses }).kind, "invalid", String(guesses));
    }
  });

  it("rejects a missing or malformed date", () => {
    for (const date of [undefined, "", "2026-13-01", "2026-02-30", "15/12/2026", 20261215]) {
      assert.equal(parseGameResult({ date, won: true, guesses: 3 }).kind, "invalid", String(date));
    }
  });

  it("rejects a non-boolean won flag and non-object bodies", () => {
    assert.equal(parseGameResult({ date: DATE, won: "yes", guesses: 3 }).kind, "invalid");
    assert.equal(parseGameResult(null).kind, "invalid");
    assert.equal(parseGameResult([true, 3]).kind, "invalid");
  });
});

describe("isRecordableDay", () => {
  it("accepts today and yesterday, so a game finished just after midnight still counts", () => {
    assert.equal(isRecordableDay("2026-12-15", "2026-12-15"), true);
    assert.equal(isRecordableDay("2026-12-14", "2026-12-15"), true);
  });

  it("rejects older and future days", () => {
    assert.equal(isRecordableDay("2026-12-13", "2026-12-15"), false);
    assert.equal(isRecordableDay("2026-12-16", "2026-12-15"), false);
  });
});
