import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { boardResult, boardStatus, isRecordableDay, parseDayBoard, parseRecordedGame } from "./game-result.ts";

const DATE = "2026-12-15";
const WORD = "REACT";
const MISSES = ["CRANE", "STOMP", "BLIND", "FUDGY", "WHISK", "PLANT"];

describe("parseDayBoard", () => {
  it("accepts a puzzle date with up to six five-letter guesses", () => {
    assert.deepEqual(parseDayBoard({ date: DATE, guesses: ["CRANE", WORD] }), { date: DATE, guesses: ["CRANE", WORD] });
    assert.deepEqual(parseDayBoard({ date: DATE, guesses: MISSES }), { date: DATE, guesses: MISSES });
  });

  it("ignores a client-supplied userId, won flag or guess count", () => {
    const board = parseDayBoard({ userId: 42, won: true, count: 1, date: DATE, guesses: ["CRANE"] });
    assert.deepEqual(board, { date: DATE, guesses: ["CRANE"] });
  });

  it("rejects malformed guesses", () => {
    for (const guesses of [3, "CRANE", ["CRAN"], ["crane"], ["CRANE1"], Array(7).fill("CRANE"), null]) {
      assert.equal(parseDayBoard({ date: DATE, guesses }), null, JSON.stringify(guesses));
    }
  });

  it("rejects a missing or malformed date", () => {
    for (const date of [undefined, "", "2026-13-01", "2026-02-30", "15/12/2026", 20261215]) {
      assert.equal(parseDayBoard({ date, guesses: ["CRANE"] }), null, String(date));
    }
  });

  it("rejects non-object bodies", () => {
    assert.equal(parseDayBoard(null), null);
    assert.equal(parseDayBoard([DATE, ["CRANE"]]), null);
  });
});

describe("boardStatus", () => {
  it("is won when the last guess is the word", () => {
    assert.equal(boardStatus(["CRANE", WORD], WORD), "won");
  });

  it("is lost after six misses", () => {
    assert.equal(boardStatus(MISSES, WORD), "lost");
  });

  it("is playing while guesses remain", () => {
    assert.equal(boardStatus([], WORD), "playing");
    assert.equal(boardStatus(["CRANE"], WORD), "playing");
  });

  it("is invalid when guesses continue after the word was found", () => {
    assert.equal(boardStatus([WORD, "CRANE"], WORD), null);
  });
});

describe("boardResult", () => {
  it("reports a win with the number of guesses used", () => {
    assert.deepEqual(boardResult({ date: DATE, guesses: ["CRANE", WORD] }, WORD), { date: DATE, won: true, guesses: 2 });
  });

  it("reports a loss after six misses", () => {
    assert.deepEqual(boardResult({ date: DATE, guesses: MISSES }, WORD), { date: DATE, won: false, guesses: 6 });
  });

  it("reports nothing for an unfinished or invalid board", () => {
    assert.equal(boardResult({ date: DATE, guesses: [] }, WORD), null);
    assert.equal(boardResult({ date: DATE, guesses: ["CRANE"] }, WORD), null);
    assert.equal(boardResult({ date: DATE, guesses: [WORD, "CRANE"] }, WORD), null);
  });
});

describe("parseRecordedGame", () => {
  it("accepts a recorded result with its guessed words", () => {
    const recorded = { result: { date: DATE, won: true, guesses: 2 }, words: ["CRANE", WORD] };
    assert.deepEqual(parseRecordedGame(recorded), recorded);
  });

  it("accepts a result recorded before guessed words were stored", () => {
    const recorded = { result: { date: DATE, won: false, guesses: 6 }, words: [] };
    assert.deepEqual(parseRecordedGame(recorded), recorded);
  });

  it("rejects words that do not match the guess count", () => {
    assert.equal(parseRecordedGame({ result: { date: DATE, won: true, guesses: 3 }, words: ["CRANE", WORD] }), null);
  });

  it("rejects malformed results", () => {
    for (const input of [
      null,
      { result: null, words: [] },
      { result: { date: DATE, won: true, guesses: 0 }, words: [] },
      { result: { date: DATE, won: true, guesses: 2.5 }, words: [] },
      { result: { date: DATE, won: "yes", guesses: 2 }, words: [] },
      { result: { date: "2026-02-30", won: true, guesses: 2 }, words: [] },
      { result: { date: DATE, won: true, guesses: 1 }, words: ["react"] },
      { result: { date: DATE, won: true, guesses: 1 } },
    ]) {
      assert.equal(parseRecordedGame(input), null, JSON.stringify(input));
    }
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
