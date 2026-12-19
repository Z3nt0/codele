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

  it("marks a repeated letter absent once the answer's copies are used by correct positions", () => {
    assert.deepEqual(evaluateGuess("AREAS", "BREAD"), ["absent", "correct", "correct", "correct", "absent"]);
  });

  it("marks a repeated letter present only as many times as the answer contains it", () => {
    assert.deepEqual(evaluateGuess("ERASE", "BREAD"), ["present", "correct", "present", "absent", "absent"]);
  });

  it("does not mark a repeated letter present when its only copy is correct elsewhere", () => {
    assert.deepEqual(evaluateGuess("TREES", "BREAD"), ["absent", "correct", "correct", "absent", "absent"]);
    assert.deepEqual(evaluateGuess("ARRAY", "BREAD"), ["absent", "correct", "absent", "correct", "absent"]);
  });

  it("marks each copy present when the answer repeats the letter elsewhere", () => {
    assert.deepEqual(evaluateGuess("LLAMA", "BALLS"), ["present", "present", "present", "absent", "absent"]);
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

  it("keeps a letter's strongest status when a duplicate in the same guess is absent", () => {
    const statuses = keyboardStatuses(["TREES"], "BREAD");
    assert.equal(statuses.E, "correct");
  });
});
