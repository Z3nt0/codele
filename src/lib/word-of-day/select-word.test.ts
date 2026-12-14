import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { findDefinition, selectNextWord } from "./select-word.ts";

const LIST = [
  { word: "CACHE", definition: "Fast storage." },
  { word: "PROXY", definition: "An intermediary server." },
  { word: "QUERY", definition: "A request for data." },
];

describe("selectNextWord", () => {
  it("returns the first entry when nothing has been used", () => {
    assert.equal(selectNextWord(LIST, new Set())?.word, "CACHE");
  });

  it("skips words already used, keeping list order", () => {
    assert.equal(selectNextWord(LIST, new Set(["CACHE"]))?.word, "PROXY");
    assert.equal(selectNextWord(LIST, new Set(["CACHE", "PROXY"]))?.word, "QUERY");
  });

  it("ignores used words that are not in the list", () => {
    assert.equal(selectNextWord(LIST, new Set(["NGINX", "PROXY"]))?.word, "CACHE");
  });

  it("returns null when every word has been used", () => {
    assert.equal(selectNextWord(LIST, new Set(["CACHE", "PROXY", "QUERY"])), null);
  });
});

describe("findDefinition", () => {
  it("returns the definition for a listed word", () => {
    assert.equal(findDefinition(LIST, "PROXY"), "An intermediary server.");
  });

  it("returns null for a word that is not listed", () => {
    assert.equal(findDefinition(LIST, "NGINX"), null);
  });
});
