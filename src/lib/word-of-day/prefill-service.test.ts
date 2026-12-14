import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { prefillUpcomingDays, toPublicPrefillReport } from "./prefill-service.ts";
import type { ParsedCandidates, Rejection, WordCandidate, WordGenerator, WordVerifier } from "./candidate.ts";
import { FakeStore } from "./fake-store.test-support.ts";

const NOW = new Date("2026-12-14T16:30:00.000Z");
const RESERVED = ["CACHE", "PROXY"];

function aiWord(word: string): WordCandidate {
  return { word, definition: `${word} definition.`, hint: "A clue that hides the answer.", funFact: `${word} fact.` };
}

class FakeGenerator implements WordGenerator {
  readonly source = "ai:fake-model";
  readonly requests: { count: number; excludedWords: readonly string[] }[] = [];
  private readonly respond: () => Promise<WordCandidate[]>;
  private readonly malformed: readonly Rejection[];

  constructor(respond: () => Promise<WordCandidate[]>, malformed: readonly Rejection[] = []) {
    this.respond = respond;
    this.malformed = malformed;
  }

  async generate(request: { count: number; excludedWords: readonly string[] }): Promise<ParsedCandidates> {
    this.requests.push(request);
    return { candidates: await this.respond(), malformed: this.malformed };
  }
}

class FakeVerifier implements WordVerifier {
  readonly checked: string[] = [];
  private readonly verdict: (word: string) => Promise<boolean>;

  constructor(verdict: (word: string) => Promise<boolean> = async () => true) {
    this.verdict = verdict;
  }

  async isRealWord(word: string): Promise<boolean> {
    this.checked.push(word);
    return this.verdict(word);
  }
}

const prefill = (store: FakeStore, generator: WordGenerator, days = 3, verifier: WordVerifier = new FakeVerifier()) =>
  prefillUpcomingDays({ now: NOW, days, store, generator, verifier, reservedWords: RESERVED });

describe("prefillUpcomingDays", () => {
  it("assigns validated AI words to each missing day starting today in Manila", async () => {
    const store = new FakeStore();
    const generator = new FakeGenerator(async () => [aiWord("TOKEN"), aiWord("SHELL"), aiWord("PATCH")]);
    const report = await prefill(store, generator);
    assert.deepEqual(report.assigned, [
      { dayKey: "2026-12-15", word: "TOKEN" },
      { dayKey: "2026-12-16", word: "SHELL" },
      { dayKey: "2026-12-17", word: "PATCH" },
    ]);
    assert.equal(store.rows.get("2026-12-15")?.hint, "A clue that hides the answer.");
    assert.equal(store.rows.get("2026-12-15")?.source, "ai:fake-model");
  });

  it("leaves already assigned days untouched and does not call the AI when nothing is missing", async () => {
    const store = new FakeStore();
    for (const dayKey of ["2026-12-15", "2026-12-16", "2026-12-17"]) {
      store.insert(dayKey, { word: `W${dayKey.slice(-2)}XY` });
    }
    const generator = new FakeGenerator(async () => [aiWord("TOKEN")]);
    const report = await prefill(store, generator);
    assert.deepEqual(report.alreadyAssigned, ["2026-12-15", "2026-12-16", "2026-12-17"]);
    assert.equal(generator.requests.length, 0);
  });

  it("asks the AI to avoid used and reserved words and requests spare candidates", async () => {
    const store = new FakeStore();
    store.insert("2026-12-14", { word: "QUERY" });
    const generator = new FakeGenerator(async () => []);
    await prefill(store, generator);
    assert.deepEqual([...generator.requests[0].excludedWords].sort(), ["CACHE", "PROXY", "QUERY"]);
    assert.ok(generator.requests[0].count > 3);
  });

  it("skips invalid candidates and leaves days unfilled when valid ones run out", async () => {
    const store = new FakeStore();
    store.insert("2026-12-14", { word: "QUERY" });
    const generator = new FakeGenerator(async () => [aiWord("QUERY"), aiWord("CACHE"), aiWord("SERVER"), aiWord("TOKEN")]);
    const report = await prefill(store, generator);
    assert.deepEqual(report.assigned, [{ dayKey: "2026-12-15", word: "TOKEN" }]);
    assert.deepEqual(report.unfilled, ["2026-12-16", "2026-12-17"]);
    assert.deepEqual(
      report.rejected.map((entry) => entry.reason),
      ["already-used", "reserved", "not-five-letters"],
    );
  });

  it("leaves every missing day unfilled and reports the error when the AI call fails", async () => {
    const store = new FakeStore();
    const generator = new FakeGenerator(async () => {
      throw new Error("quota exceeded");
    });
    const report = await prefill(store, generator);
    assert.deepEqual(report.unfilled, ["2026-12-15", "2026-12-16", "2026-12-17"]);
    assert.equal(report.generatorError, "quota exceeded");
    assert.equal(store.rows.size, 0);
  });

  it("moves to the next candidate when a word was taken concurrently", async () => {
    const store = new FakeStore();
    const generator = new FakeGenerator(async () => [aiWord("TOKEN"), aiWord("SHELL")]);
    store.beforeCreate = () => {
      store.beforeCreate = null;
      store.insert("2026-12-01", { word: "TOKEN" });
    };
    const report = await prefill(store, generator, 1);
    assert.deepEqual(report.assigned, [{ dayKey: "2026-12-15", word: "SHELL" }]);
  });

  it("counts a day another run filled concurrently as already assigned", async () => {
    const store = new FakeStore();
    const generator = new FakeGenerator(async () => [aiWord("TOKEN"), aiWord("SHELL")]);
    store.beforeCreate = () => {
      store.beforeCreate = null;
      store.insert("2026-12-15", { word: "PIXEL" });
    };
    const report = await prefill(store, generator, 1);
    assert.deepEqual(report.assigned, []);
    assert.deepEqual(report.alreadyAssigned, ["2026-12-15"]);
    assert.deepEqual(report.unfilled, []);
  });
  it("reports malformed entries but still assigns the valid candidates in the batch", async () => {
    const store = new FakeStore();
    const generator = new FakeGenerator(async () => [aiWord("TOKEN")], [{ word: "(unknown)", reason: "malformed" }]);
    const report = await prefill(store, generator, 1);
    assert.deepEqual(report.assigned, [{ dayKey: "2026-12-15", word: "TOKEN" }]);
    assert.deepEqual(report.rejected, [{ word: "(unknown)", reason: "malformed" }]);
  });

  it("rejects invented words the dictionary does not know and uses the next candidate", async () => {
    const store = new FakeStore();
    const generator = new FakeGenerator(async () => [aiWord("QZXJV"), aiWord("TOKEN")]);
    const verifier = new FakeVerifier(async (word) => word !== "QZXJV");
    const report = await prefill(store, generator, 1, verifier);
    assert.deepEqual(report.assigned, [{ dayKey: "2026-12-15", word: "TOKEN" }]);
    assert.deepEqual(report.rejected, [{ word: "QZXJV", reason: "not-in-dictionary" }]);
  });

  it("fails closed when the dictionary is unavailable, leaving the day for the curated fallback", async () => {
    const store = new FakeStore();
    const generator = new FakeGenerator(async () => [aiWord("TOKEN")]);
    const verifier = new FakeVerifier(async () => {
      throw new Error("dictionary down");
    });
    const report = await prefill(store, generator, 1, verifier);
    assert.deepEqual(report.unfilled, ["2026-12-15"]);
    assert.deepEqual(report.rejected, [{ word: "TOKEN", reason: "dictionary-unavailable" }]);
    assert.equal(store.rows.size, 0);
  });

  it("only looks up candidates it is about to assign", async () => {
    const store = new FakeStore();
    const generator = new FakeGenerator(async () => [aiWord("TOKEN"), aiWord("SHELL"), aiWord("PATCH")]);
    const verifier = new FakeVerifier();
    await prefill(store, generator, 1, verifier);
    assert.deepEqual(verifier.checked, ["TOKEN"]);
  });
});

describe("toPublicPrefillReport", () => {
  it("replaces the provider error message with a flag", () => {
    const report = {
      assigned: [],
      alreadyAssigned: [],
      unfilled: ["2026-12-15"],
      rejected: [],
      generatorError: "API key not valid. Please pass a valid API key.",
    };
    const published = toPublicPrefillReport(report);
    assert.equal(published.generatorFailed, true);
    assert.equal(JSON.stringify(published).includes("API key"), false);
    assert.equal(toPublicPrefillReport({ ...report, generatorError: null }).generatorFailed, false);
  });
});
