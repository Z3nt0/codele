import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { evaluateGuess, keyboardStatuses } from "./letter-status.ts";

describe("evaluateGuess", () => {
  it("marks a letter in the same position as correct", () => {
    assert.deepEqual(evaluateGuess("CODES", "CODER"), ["correct", "correct", "correct", "correct", "absent"]);
  });

  it("marks a letter elsewhere in the word as present", () => {
    assert.deepEqual(evaluateGuess("DOCER", "CODER"), ["present", "correct", "present", "correct", "correct"]);
  });

  it("marks a letter not in the word as absent", () => {
    assert.deepEqual(evaluateGuess("XXXXX", "CODER"), ["absent", "absent", "absent", "absent", "absent"]);
  });
});

describe("keyboardStatuses", () => {
  it("returns no status for letters that were never guessed", () => {
    assert.deepEqual(keyboardStatuses([], "CODER"), {});
  });

  it("keeps the strongest status a letter has reached across guesses", () => {
    const statuses = keyboardStatuses(["DRAKE", "CODER"], "CODER");
    assert.equal(statuses.D, "correct");
    assert.equal(statuses.R, "correct");
    assert.equal(statuses.A, "absent");
    assert.equal(statuses.K, "absent");
  });

  it("does not downgrade a correct letter when a later guess places it elsewhere", () => {
    const statuses = keyboardStatuses(["CODER", "OCDER"], "CODER");
    assert.equal(statuses.C, "correct");
    assert.equal(statuses.O, "correct");
  });
});
