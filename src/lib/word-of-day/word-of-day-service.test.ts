import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getOrAssignWordOfDay, WordListExhaustedError } from "./word-of-day-service.ts";
import { FakeStore } from "./fake-store.test-support.ts";

const NOW = new Date("2026-12-14T16:30:00.000Z");
const TODAY = "2026-12-15";
const LIST = [
  { word: "CACHE", definition: "Fast storage." },
  { word: "PROXY", definition: "An intermediary server." },
];

const run = (store: FakeStore) => getOrAssignWordOfDay({ now: NOW, store, list: LIST });

describe("getOrAssignWordOfDay", () => {
  it("returns the AI-written content stored for the Manila day", async () => {
    const store = new FakeStore();
    store.insert(TODAY, { word: "TOKEN", definition: "A credential.", hint: "Proof of identity.", funFact: "Fact." });
    assert.deepEqual(await run(store), {
      id: 1,
      word: "TOKEN",
      date: TODAY,
      definition: "A credential.",
      hint: "Proof of identity.",
      funFact: "Fact.",
    });
  });

  it("falls back to the curated definition for legacy rows without stored content", async () => {
    const store = new FakeStore();
    store.insert(TODAY, { word: "PROXY" });
    const result = await run(store);
    assert.equal(result.definition, "An intermediary server.");
    assert.equal(result.hint, null);
    assert.equal(result.funFact, null);
  });

  it("assigns the first unused curated word, storing its definition, when the day was not prefilled", async () => {
    const store = new FakeStore();
    store.insert("2026-12-14", { word: "CACHE" });
    const result = await run(store);
    assert.equal(result.word, "PROXY");
    assert.equal(store.rows.get(TODAY)?.definition, "An intermediary server.");
    assert.equal(store.rows.get(TODAY)?.source, "curated-list");
  });

  it("returns the concurrent winner when another request assigns the day first", async () => {
    const store = new FakeStore();
    store.beforeCreate = () => {
      store.beforeCreate = null;
      store.insert(TODAY, { word: "CACHE" });
    };
    const result = await run(store);
    assert.equal(result.word, "CACHE");
    assert.equal(store.rows.size, 1);
  });

  it("returns the concurrent winner when it used the last unused word", async () => {
    const store = new FakeStore();
    store.insert("2026-12-14", { word: "CACHE" });
    store.beforeListUsedWords = () => {
      store.beforeListUsedWords = null;
      store.insert(TODAY, { word: "PROXY" });
    };
    assert.equal((await run(store)).word, "PROXY");
  });

  it("returns the concurrent winner when the final insert attempt conflicts on the day", async () => {
    const store = new FakeStore();
    let attempts = 0;
    store.create = async () => {
      attempts++;
      if (attempts === 3) {
        store.insert(TODAY, { word: "CACHE" });
      }
      return { kind: "conflict" };
    };
    assert.equal((await run(store)).word, "CACHE");
    assert.equal(attempts, 3);
  });

  it("fails instead of repeating a word when the list is exhausted", async () => {
    const store = new FakeStore();
    store.insert("2026-12-13", { word: "CACHE" });
    store.insert("2026-12-14", { word: "PROXY" });
    await assert.rejects(run(store), WordListExhaustedError);
    assert.equal(store.rows.has(TODAY), false);
  });

  it("gives legacy words outside the list a placeholder definition", async () => {
    const store = new FakeStore();
    store.insert(TODAY, { word: "NGINX" });
    assert.equal((await run(store)).definition, "Definition not available.");
  });
});
