import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { summarizeResults } from "./streaks.ts";

const TODAY = "2026-12-15";
const won = (dayKey: string, guesses = 3) => ({ dayKey, won: true, guesses });
const lost = (dayKey: string) => ({ dayKey, won: false, guesses: 6 });

describe("summarizeResults", () => {
  it("is all zeros for a player with no games", () => {
    assert.deepEqual(summarizeResults([], TODAY), { played: 0, won: 0, currentStreak: 0, maxStreak: 0 });
  });

  it("counts consecutive winning days ending today as the current streak", () => {
    const summary = summarizeResults([won("2026-12-13"), won("2026-12-14"), won("2026-12-15")], TODAY);
    assert.equal(summary.currentStreak, 3);
    assert.equal(summary.maxStreak, 3);
  });

  it("keeps the streak alive through yesterday when today is not played yet", () => {
    assert.equal(summarizeResults([won("2026-12-13"), won("2026-12-14")], TODAY).currentStreak, 2);
  });

  it("breaks the current streak after a skipped day", () => {
    const summary = summarizeResults([won("2026-12-11"), won("2026-12-12"), won("2026-12-13")], TODAY);
    assert.equal(summary.currentStreak, 0);
    assert.equal(summary.maxStreak, 3);
  });

  it("breaks the streak on a loss", () => {
    const summary = summarizeResults([won("2026-12-12"), won("2026-12-13"), lost("2026-12-14"), won("2026-12-15")], TODAY);
    assert.equal(summary.currentStreak, 1);
    assert.equal(summary.maxStreak, 2);
  });

  it("is zero when today was lost", () => {
    assert.equal(summarizeResults([won("2026-12-14"), lost("2026-12-15")], TODAY).currentStreak, 0);
  });

  it("does not count wins on non-consecutive days as one streak", () => {
    assert.equal(summarizeResults([won("2026-12-01"), won("2026-12-03"), won("2026-12-05")], TODAY).maxStreak, 1);
  });

  it("counts played and won, regardless of input order", () => {
    const summary = summarizeResults([won("2026-12-15"), lost("2026-12-13"), won("2026-12-14")], TODAY);
    assert.deepEqual(summary, { played: 3, won: 2, currentStreak: 2, maxStreak: 2 });
  });

  it("carries a streak across a month boundary", () => {
    assert.equal(summarizeResults([won("2026-11-30"), won("2026-12-01")], "2026-12-01").currentStreak, 2);
  });
});
