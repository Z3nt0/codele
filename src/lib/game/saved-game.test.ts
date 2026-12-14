import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  PENDING_RESULT_KEY,
  SAVED_BOARD_KEY,
  canDeliver,
  clearPendingResult,
  finishedResult,
  newerBoard,
  readBoard,
  readPendingResult,
  restoreBoard,
  resultDelivery,
  writeBoard,
  writePendingResult,
  type PendingResult,
  type SavedBoard,
} from "./saved-game.ts";

const DATE = "2026-12-15";
const YESTERDAY = "2026-12-14";
const WORD = "REACT";
const MISSES = ["CRANE", "STOMP", "BLIND", "FUDGY", "WHISK", "PLANT"];

function fakeStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const storage = {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    removeItem: (key: string) => {
      items.delete(key);
    },
  };
  return { items, access: () => storage };
}

function failingMethods() {
  const storage = {
    getItem: (): string | null => {
      throw new Error("SecurityError");
    },
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
    removeItem: () => {
      throw new Error("SecurityError");
    },
  };
  return () => storage;
}

function blockedAccess(): never {
  throw new Error("SecurityError: localStorage is disabled");
}

const guestWin: PendingResult = { result: { date: DATE, won: true, guesses: 2 }, owner: { kind: "guest" } };
const aliceWin: PendingResult = {
  result: { date: DATE, won: true, guesses: 2 },
  owner: { kind: "account", userId: "alice" },
};

describe("restoreBoard", () => {
  it("starts a fresh game when nothing is saved", () => {
    assert.deepEqual(restoreBoard(null, DATE, WORD), { guesses: [], status: "playing" });
  });

  it("starts a fresh game when the saved board is from another day", () => {
    const saved: SavedBoard = { date: YESTERDAY, guesses: ["CRANE"] };
    assert.deepEqual(restoreBoard(saved, DATE, WORD), { guesses: [], status: "playing" });
  });

  it("restores an in-progress board for today", () => {
    const saved: SavedBoard = { date: DATE, guesses: ["CRANE", "STOMP"] };
    assert.deepEqual(restoreBoard(saved, DATE, WORD), { guesses: ["CRANE", "STOMP"], status: "playing" });
  });

  it("restores a won board so the game cannot be replayed", () => {
    const saved: SavedBoard = { date: DATE, guesses: ["CRANE", WORD] };
    assert.deepEqual(restoreBoard(saved, DATE, WORD), { guesses: ["CRANE", WORD], status: "won" });
  });

  it("restores a lost board after six misses", () => {
    assert.deepEqual(restoreBoard({ date: DATE, guesses: MISSES }, DATE, WORD), { guesses: MISSES, status: "lost" });
  });

  it("discards a board whose guesses continue after the word was found", () => {
    const saved: SavedBoard = { date: DATE, guesses: [WORD, "CRANE"] };
    assert.deepEqual(restoreBoard(saved, DATE, WORD), { guesses: [], status: "playing" });
  });
});

describe("finishedResult", () => {
  it("reports a win with the number of guesses used", () => {
    assert.deepEqual(finishedResult({ date: DATE, guesses: ["CRANE", WORD] }, WORD), {
      date: DATE,
      won: true,
      guesses: 2,
    });
  });

  it("reports a loss after six misses", () => {
    assert.deepEqual(finishedResult({ date: DATE, guesses: MISSES }, WORD), { date: DATE, won: false, guesses: 6 });
  });

  it("reports nothing while the game is still in progress", () => {
    assert.equal(finishedResult({ date: DATE, guesses: ["CRANE"] }, WORD), null);
  });
});

describe("newerBoard", () => {
  it("restores today's stored board when another tab has submitted more guesses", () => {
    const stored: SavedBoard = { date: DATE, guesses: ["CRANE", WORD] };
    assert.deepEqual(newerBoard(stored, DATE, WORD, 1), { guesses: ["CRANE", WORD], status: "won" });
  });

  it("ignores a stored board that is not ahead of this tab", () => {
    assert.equal(newerBoard({ date: DATE, guesses: ["CRANE"] }, DATE, WORD, 1), null);
    assert.equal(newerBoard({ date: DATE, guesses: ["CRANE"] }, DATE, WORD, 2), null);
  });

  it("ignores a stored board from another day", () => {
    assert.equal(newerBoard({ date: YESTERDAY, guesses: MISSES }, DATE, WORD, 0), null);
  });

  it("ignores a stored board that is not a valid game for today's word", () => {
    assert.equal(newerBoard({ date: DATE, guesses: [WORD, "CRANE"] }, DATE, WORD, 1), null);
  });

  it("ignores a missing board", () => {
    assert.equal(newerBoard(null, DATE, WORD, 0), null);
  });
});

describe("readBoard and writeBoard", () => {
  it("round-trips a board", () => {
    const { access } = fakeStorage();
    const board: SavedBoard = { date: DATE, guesses: ["CRANE", WORD] };
    writeBoard(access, board);
    assert.deepEqual(readBoard(access), board);
  });

  it("returns null when nothing is stored", () => {
    assert.equal(readBoard(fakeStorage().access), null);
  });

  it("returns null for corrupt or tampered data", () => {
    const corrupt = [
      "not json",
      "null",
      "[]",
      JSON.stringify({ version: 1, date: "2026-13-01", guesses: [] }),
      JSON.stringify({ version: 1, date: DATE, guesses: ["CRAN"] }),
      JSON.stringify({ version: 1, date: DATE, guesses: ["crane"] }),
      JSON.stringify({ version: 1, date: DATE, guesses: Array(7).fill("CRANE") }),
      JSON.stringify({ version: 1, date: DATE, guesses: "CRANE" }),
    ];
    for (const value of corrupt) {
      assert.equal(readBoard(fakeStorage({ [SAVED_BOARD_KEY]: value }).access), null, value);
    }
  });

  it("ignores a board from an unknown storage version", () => {
    for (const version of [undefined, 0, 2]) {
      const value = JSON.stringify({ version, date: DATE, guesses: ["CRANE"] });
      assert.equal(readBoard(fakeStorage({ [SAVED_BOARD_KEY]: value }).access), null, String(version));
    }
  });

  it("treats unavailable storage as empty and never throws", () => {
    for (const access of [failingMethods(), blockedAccess]) {
      assert.equal(readBoard(access), null);
      assert.doesNotThrow(() => writeBoard(access, { date: DATE, guesses: [] }));
    }
  });
});

describe("pending result storage", () => {
  it("round-trips guest and account results", () => {
    for (const pending of [guestWin, aliceWin]) {
      const { access } = fakeStorage();
      writePendingResult(access, pending);
      assert.deepEqual(readPendingResult(access), pending);
    }
  });

  it("keeps yesterday's result exactly as it finished, independent of today's board", () => {
    const { access } = fakeStorage();
    const yesterday: PendingResult = { result: { date: YESTERDAY, won: true, guesses: 6 }, owner: { kind: "guest" } };
    writePendingResult(access, yesterday);
    writeBoard(access, { date: DATE, guesses: ["CRANE"] });
    assert.deepEqual(readPendingResult(access), yesterday);
  });

  it("returns null for corrupt or tampered data", () => {
    const corrupt = [
      "not json",
      JSON.stringify({ version: 1, result: { date: DATE, won: true, guesses: 9 }, owner: { kind: "guest" } }),
      JSON.stringify({ version: 1, result: { date: DATE, won: true, guesses: 2 }, owner: { kind: "admin" } }),
      JSON.stringify({ version: 1, result: { date: DATE, won: true, guesses: 2 }, owner: { kind: "account" } }),
      JSON.stringify({ version: 1, result: { date: DATE, won: true, guesses: 2 }, owner: { kind: "account", userId: "" } }),
      JSON.stringify({ version: 1, result: null, owner: { kind: "guest" } }),
      JSON.stringify({ version: 2, result: { date: DATE, won: true, guesses: 2 }, owner: { kind: "guest" } }),
    ];
    for (const value of corrupt) {
      assert.equal(readPendingResult(fakeStorage({ [PENDING_RESULT_KEY]: value }).access), null, value);
    }
  });

  it("clears only the result that was delivered", () => {
    const { access } = fakeStorage();
    writePendingResult(access, aliceWin);
    clearPendingResult(access, guestWin);
    assert.deepEqual(readPendingResult(access), aliceWin);
    clearPendingResult(access, aliceWin);
    assert.equal(readPendingResult(access), null);
  });

  it("treats unavailable storage as empty and never throws", () => {
    for (const access of [failingMethods(), blockedAccess]) {
      assert.equal(readPendingResult(access), null);
      assert.doesNotThrow(() => writePendingResult(access, guestWin));
      assert.doesNotThrow(() => clearPendingResult(access, guestWin));
    }
  });
});

describe("canDeliver", () => {
  it("lets whoever signs in claim a guest result", () => {
    assert.equal(canDeliver(guestWin, "alice"), true);
    assert.equal(canDeliver(guestWin, "bob"), true);
  });

  it("delivers an account result only for the account that played it", () => {
    assert.equal(canDeliver(aliceWin, "alice"), true);
    assert.equal(canDeliver(aliceWin, "bob"), false);
  });
});

describe("resultDelivery", () => {
  it("reports a newly stored result as saved", () => {
    assert.deepEqual(resultDelivery(200), { kind: "saved" });
  });

  it("reports a day the account already has a result for as already recorded", () => {
    assert.deepEqual(resultDelivery(409), { kind: "already-recorded" });
  });

  it("keeps the result pending when the session is missing", () => {
    assert.deepEqual(resultDelivery(401), { kind: "keep-pending" });
  });

  it("stops retrying a result the server will never accept", () => {
    assert.deepEqual(resultDelivery(400), { kind: "rejected" });
    assert.deepEqual(resultDelivery(422), { kind: "rejected" });
  });

  it("keeps the result pending after a server failure", () => {
    assert.deepEqual(resultDelivery(500), { kind: "keep-pending" });
    assert.deepEqual(resultDelivery(503), { kind: "keep-pending" });
  });
});
