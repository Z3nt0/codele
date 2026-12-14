import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { addDays, dayKeyToUtcDate, manilaDayKey } from "./day-key.ts";

const HOST_TIME_ZONES = ["UTC", "Asia/Manila", "America/New_York", "Europe/London", "Pacific/Kiritimati", "Pacific/Pago_Pago"];
const DAY_KEY_MODULE_URL = new URL("./day-key.ts", import.meta.url).href;

const BOUNDARY_CASES = [
  { name: "keeps the previous Manila day one millisecond before Manila midnight", instant: "2026-12-14T15:59:59.999Z", expected: "2026-12-14" },
  { name: "starts the next Manila day exactly at Manila midnight (16:00 UTC)", instant: "2026-12-14T16:00:00.000Z", expected: "2026-12-15" },
  { name: "rolls over the year in Manila time", instant: "2026-12-31T16:00:00.000Z", expected: "2027-01-01" },
  { name: "rolls over the month in Manila time", instant: "2027-02-28T16:00:00.000Z", expected: "2027-03-01" },
  { name: "is unaffected by a US daylight-saving transition instant", instant: "2026-03-08T07:00:00.000Z", expected: "2026-03-08" },
];

function dayKeysInFreshProcess(hostTimeZone: string, instants: readonly string[]): string[] {
  const script = `
    const { manilaDayKey } = await import(${JSON.stringify(DAY_KEY_MODULE_URL)});
    const instants = JSON.parse(process.argv[1]);
    process.stdout.write(JSON.stringify(instants.map((instant) => manilaDayKey(new Date(instant)))));
  `;
  const child = spawnSync(
    process.execPath,
    ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--input-type=module", "--eval", script, JSON.stringify(instants)],
    { env: { ...process.env, TZ: hostTimeZone }, encoding: "utf8" },
  );
  assert.equal(child.status, 0, child.stderr);
  return JSON.parse(child.stdout);
}

describe("manilaDayKey", () => {
  for (const hostTimeZone of HOST_TIME_ZONES) {
    describe(`in a process whose host time zone is ${hostTimeZone}`, () => {
      const actual = dayKeysInFreshProcess(
        hostTimeZone,
        BOUNDARY_CASES.map((testCase) => testCase.instant),
      );

      BOUNDARY_CASES.forEach((testCase, index) => {
        it(testCase.name, () => {
          assert.equal(actual[index], testCase.expected);
        });
      });
    });
  }
});

describe("dayKeyToUtcDate", () => {
  it("maps a day key to midnight UTC of the same calendar date", () => {
    assert.equal(dayKeyToUtcDate("2026-12-15").toISOString(), "2026-12-15T00:00:00.000Z");
  });

  it("round-trips through the Manila day key", () => {
    const dayKey = manilaDayKey(new Date("2026-12-14T16:30:00.000Z"));
    assert.equal(dayKeyToUtcDate(dayKey).toISOString().slice(0, 10), dayKey);
  });

  it("rejects malformed and impossible dates", () => {
    for (const invalid of ["2026-2-01", "2026-02-30", "2026-13-01", "20261215", ""]) {
      assert.throws(() => dayKeyToUtcDate(invalid), RangeError, invalid);
    }
  });
});

describe("addDays", () => {
  it("moves across month, year, and leap-day boundaries", () => {
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
    assert.equal(addDays("2028-02-28", 1), "2028-02-29");
    assert.equal(addDays("2026-03-01", -1), "2026-02-28");
    assert.equal(addDays("2026-12-15", 0), "2026-12-15");
  });

  it("rejects an invalid day key", () => {
    assert.throws(() => addDays("2026-02-30", 1), RangeError);
  });
});
