import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DictionaryUnavailableError, DictionaryWordVerifier } from "./dictionary-word-verifier.ts";

function fakeFetch(status: number) {
  const calls: { url: string; signal: AbortSignal | null | undefined }[] = [];
  const fetchImpl = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    calls.push({ url: String(input), signal: init?.signal });
    return new Response(status === 200 ? "[]" : "{}", { status });
  };
  return { calls, fetchImpl: fetchImpl as typeof fetch };
}

describe("DictionaryWordVerifier", () => {
  it("treats a dictionary entry as a real word and looks it up in lowercase with a timeout", async () => {
    const { calls, fetchImpl } = fakeFetch(200);
    assert.equal(await new DictionaryWordVerifier({ fetch: fetchImpl }).isRealWord("TOKEN"), true);
    assert.equal(calls[0].url, "https://api.dictionaryapi.dev/api/v2/entries/en/token");
    assert.ok(calls[0].signal instanceof AbortSignal);
  });

  it("treats a 404 as not a real word", async () => {
    const { fetchImpl } = fakeFetch(404);
    assert.equal(await new DictionaryWordVerifier({ fetch: fetchImpl }).isRealWord("QZXJV"), false);
  });

  it("raises when the dictionary is unavailable or rate limited", async () => {
    for (const status of [429, 500, 502]) {
      const { fetchImpl } = fakeFetch(status);
      await assert.rejects(new DictionaryWordVerifier({ fetch: fetchImpl }).isRealWord("TOKEN"), DictionaryUnavailableError);
    }
  });

  it("raises when the request itself fails", async () => {
    const failing = (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    await assert.rejects(new DictionaryWordVerifier({ fetch: failing }).isRealWord("TOKEN"), DictionaryUnavailableError);
  });
});
