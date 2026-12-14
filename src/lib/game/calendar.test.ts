import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildCalendar, intensityFor } from "./calendar.ts";

const TODAY = "2026-12-15";

describe("buildCalendar", () => {
  it("lays out full Sunday-to-Saturday weeks ending with the week that contains today", () => {
    const calendar = buildCalendar([], TODAY, 53);
    assert.equal(calendar.weeks.length, 53);
    assert.ok(calendar.weeks.every((week) => week.length === 7));
    const lastWeek = calendar.weeks[52];
    assert.equal(lastWeek[0].dayKey, "2026-12-13");
    assert.equal(lastWeek[2].dayKey, TODAY);
    assert.equal(calendar.weeks[0][0].dayKey, "2025-12-14");
  });

  it("marks days after today as future and earlier days without a game as empty", () => {
    const lastWeek = buildCalendar([], TODAY, 53).weeks[52];
    assert.equal(lastWeek[1].kind, "empty");
    assert.equal(lastWeek[2].kind, "empty");
    assert.equal(lastWeek[3].kind, "future");
    assert.equal(lastWeek[6].kind, "future");
  });

  it("places wins and losses on their day with the guess count", () => {
    const lastWeek = buildCalendar(
      [
        { dayKey: "2026-12-14", won: true, guesses: 2 },
        { dayKey: TODAY, won: false, guesses: 6 },
      ],
      TODAY,
      53,
    ).weeks[52];
    assert.deepEqual(lastWeek[1], { dayKey: "2026-12-14", kind: "won", guesses: 2 });
    assert.deepEqual(lastWeek[2], { dayKey: TODAY, kind: "lost", guesses: 6 });
  });

  it("ignores results outside the visible range", () => {
    const calendar = buildCalendar([{ dayKey: "2020-01-01", won: true, guesses: 1 }], TODAY, 53);
    assert.ok(calendar.weeks.flat().every((cell) => cell.kind === "empty" || cell.kind === "future"));
  });

  it("labels a month on the first week whose Sunday falls in it", () => {
    const { monthLabels, weeks } = buildCalendar([], TODAY, 53);
    const december = monthLabels.find((label) => label.label === "Dec" && label.weekIndex > 40);
    assert.ok(december);
    assert.equal(weeks[december.weekIndex][0].dayKey.slice(5, 7), "12");
    assert.equal(weeks[december.weekIndex - 1][0].dayKey.slice(5, 7), "11");
    const indexes = monthLabels.map((label) => label.weekIndex);
    assert.deepEqual(indexes, [...indexes].sort((a, b) => a - b));
  });
});

describe("intensityFor", () => {
  it("is strongest for the fewest guesses", () => {
    assert.equal(intensityFor(1), 3);
    assert.equal(intensityFor(2), 3);
    assert.equal(intensityFor(3), 2);
    assert.equal(intensityFor(4), 2);
    assert.equal(intensityFor(5), 1);
    assert.equal(intensityFor(6), 1);
  });
});
