import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CandidateParseError, parseCandidates, screenCandidates } from "./candidate.ts";

const candidate = (overrides: Partial<Record<"word" | "definition" | "hint" | "funFact", string>> = {}) => ({
  word: "PROXY",
  definition: "An intermediary server that forwards requests.",
  hint: "It stands between you and the site you visit.",
  funFact: "Early web caches were deployed as forward servers in front of whole campuses.",
  ...overrides,
});

describe("parseCandidates", () => {
  it("normalizes words to trimmed uppercase and trims text fields", () => {
    const [parsed] = parseCandidates({ candidates: [candidate({ word: " proxy ", hint: "  A middleman.  " })] }).candidates;
    assert.equal(parsed.word, "PROXY");
    assert.equal(parsed.hint, "A middleman.");
  });

  it("rejects a payload without a candidates array", () => {
    assert.throws(() => parseCandidates({ words: [] }), CandidateParseError);
    assert.throws(() => parseCandidates(null), CandidateParseError);
  });

  it("reports malformed candidates individually and keeps the valid ones", () => {
    const result = parseCandidates({
      candidates: [{ word: "PROXY", definition: "x", hint: "y" }, candidate({ word: "CACHE" }), "TOKEN", { word: 42 }],
    });
    assert.deepEqual(result.candidates.map((entry) => entry.word), ["CACHE"]);
    assert.deepEqual(result.malformed, [
      { word: "PROXY", reason: "malformed" },
      { word: "(unknown)", reason: "malformed" },
      { word: "(unknown)", reason: "malformed" },
    ]);
  });
});

describe("screenCandidates", () => {
  const screen = (candidates: ReturnType<typeof candidate>[], usedWords: string[] = [], reservedWords: string[] = []) =>
    screenCandidates(parseCandidates({ candidates }).candidates, {
      usedWords: new Set(usedWords),
      reservedWords: new Set(reservedWords),
    });

  it("rejects text containing control characters such as NUL", () => {
    const result = screen([candidate({ definition: "A server\u0000 in between." }), candidate({ word: "CACHE", funFact: "Line\u0007bell" })]);
    assert.deepEqual(result.rejected.map((entry) => entry.reason), ["invalid-characters", "invalid-characters"]);
  });

  it("accepts a valid unused candidate", () => {
    const result = screen([candidate()]);
    assert.deepEqual(result.accepted.map((entry) => entry.word), ["PROXY"]);
    assert.deepEqual(result.rejected, []);
  });

  it("rejects words that are not exactly five letters A-Z", () => {
    const result = screen([candidate({ word: "SERVER" }), candidate({ word: "C0DE5" }), candidate({ word: "CAFÉS" })]);
    assert.deepEqual(result.accepted, []);
    assert.deepEqual(result.rejected.map((entry) => entry.reason), ["not-five-letters", "not-five-letters", "not-five-letters"]);
  });

  it("rejects words already used on an earlier day", () => {
    assert.deepEqual(screen([candidate()], ["PROXY"]).rejected, [{ word: "PROXY", reason: "already-used" }]);
  });

  it("rejects words reserved for the curated fallback list", () => {
    assert.deepEqual(screen([candidate()], [], ["PROXY"]).rejected, [{ word: "PROXY", reason: "reserved" }]);
  });

  it("rejects a repeated candidate within the same batch", () => {
    const result = screen([candidate(), candidate({ word: "proxy" })]);
    assert.equal(result.accepted.length, 1);
    assert.deepEqual(result.rejected, [{ word: "PROXY", reason: "duplicate" }]);
  });

  it("rejects a hint that gives the answer away", () => {
    const result = screen([candidate({ hint: "Think of a Proxy server." })]);
    assert.deepEqual(result.rejected, [{ word: "PROXY", reason: "hint-reveals-word" }]);
  });

  it("rejects empty or overlong text", () => {
    const result = screen([
      candidate({ definition: "   " }),
      candidate({ word: "CACHE", hint: "x".repeat(161) }),
    ]);
    assert.deepEqual(result.rejected.map((entry) => entry.reason), ["missing-text", "text-too-long"]);
  });
});
