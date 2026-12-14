import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { GeminiWordGenerator } from "./gemini-word-generator.ts";
import type { GeminiModels } from "./gemini-word-generator.ts";
import { CandidateParseError } from "./candidate.ts";

type Request = Parameters<GeminiModels["generateContent"]>[0];

function fakeModels(text: string | undefined): { models: GeminiModels; requests: Request[] } {
  const requests: Request[] = [];
  return {
    requests,
    models: {
      async generateContent(request) {
        requests.push(request);
        return { text };
      },
    },
  };
}

const RESPONSE = JSON.stringify({
  candidates: [{ word: "token", definition: "A credential.", hint: "Proof of identity.", funFact: "A fact." }],
});

describe("GeminiWordGenerator", () => {
  it("requests JSON constrained by a schema with a bounded candidate count and a timeout", async () => {
    const { models, requests } = fakeModels(RESPONSE);
    await new GeminiWordGenerator({ models, model: "gemini-test" }).generate({ count: 4, excludedWords: ["CACHE", "PROXY"] });

    const [request] = requests;
    assert.equal(request.model, "gemini-test");
    assert.equal(request.config?.responseMimeType, "application/json");
    const schema = request.config?.responseJsonSchema as { properties: { candidates: { maxItems: number } } };
    assert.equal(schema.properties.candidates.maxItems, 4);
    assert.ok((request.config?.httpOptions?.timeout ?? 0) > 0);
    assert.match(String(request.contents), /CACHE, PROXY/);
  });

  it("parses the model's JSON into normalized candidates", async () => {
    const { models } = fakeModels(RESPONSE);
    const { candidates } = await new GeminiWordGenerator({ models, model: "gemini-test" }).generate({ count: 1, excludedWords: [] });
    assert.deepEqual(candidates.map((candidate) => candidate.word), ["TOKEN"]);
  });

  it("reports the model and source it generates with", () => {
    const { models } = fakeModels(RESPONSE);
    assert.equal(new GeminiWordGenerator({ models, model: "gemini-test" }).source, "ai:gemini-test");
  });

  it("raises a parse error for empty or non-JSON output", async () => {
    for (const text of [undefined, "", "TOKEN"]) {
      const { models } = fakeModels(text);
      await assert.rejects(
        new GeminiWordGenerator({ models, model: "gemini-test" }).generate({ count: 1, excludedWords: [] }),
        CandidateParseError,
      );
    }
  });
});
