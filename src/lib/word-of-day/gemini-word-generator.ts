import { GoogleGenAI } from "@google/genai";
import type { GenerateContentParameters } from "@google/genai";
import { CandidateParseError, parseCandidates } from "./candidate.ts";
import type { GenerationRequest, ParsedCandidates, WordGenerator } from "./candidate.ts";

const REQUEST_TIMEOUT_MS = 20_000;

const SYSTEM_INSTRUCTION = [
  "You write answers for Codele, a daily Wordle-style guessing game with an IT theme.",
  "Every word must be exactly five letters A-Z and a real English dictionary word, not an acronym, abbreviation, brand, or product name.",
  "Every word must have a clear, widely recognized meaning in computing, programming, networking, security, hardware, or the internet, and be fair for a tech-savvy player.",
  "definition: one sentence explaining the word's IT meaning, at most 200 characters.",
  "hint: a clue of at most 120 characters that never contains the word itself or an obvious form of it.",
  "funFact: one sentence of accurate, well-known trivia about the word in tech, at most 240 characters. Do not invent statistics or dates.",
].join("\n");

export interface GeminiModels {
  generateContent(request: GenerateContentParameters): Promise<{ readonly text?: string | undefined }>;
}

function candidateSchema(count: number) {
  return {
    type: "object",
    properties: {
      candidates: {
        type: "array",
        minItems: 1,
        maxItems: count,
        items: {
          type: "object",
          properties: {
            word: { type: "string", description: "Exactly five uppercase letters A-Z." },
            definition: { type: "string" },
            hint: { type: "string" },
            funFact: { type: "string" },
          },
          required: ["word", "definition", "hint", "funFact"],
          additionalProperties: false,
        },
      },
    },
    required: ["candidates"],
    additionalProperties: false,
  };
}

function buildPrompt(request: GenerationRequest): string {
  const excluded = request.excludedWords.length > 0 ? request.excludedWords.join(", ") : "(none)";
  return `Propose ${request.count} different candidate words.\nDo not use any of these words: ${excluded}.`;
}

function parseResponseText(text: string | undefined): ParsedCandidates {
  if (!text) {
    throw new CandidateParseError("Gemini returned no text.");
  }
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new CandidateParseError("Gemini returned text that is not JSON.");
  }
  return parseCandidates(payload);
}

export class GeminiWordGenerator implements WordGenerator {
  readonly source: string;
  private readonly models: GeminiModels;
  private readonly model: string;

  constructor(options: { models: GeminiModels; model: string }) {
    this.models = options.models;
    this.model = options.model;
    this.source = `ai:${options.model}`;
  }

  async generate(request: GenerationRequest): Promise<ParsedCandidates> {
    const response = await this.models.generateContent({
      model: this.model,
      contents: buildPrompt(request),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseJsonSchema: candidateSchema(request.count),
        temperature: 1,
        httpOptions: { timeout: REQUEST_TIMEOUT_MS },
      },
    });
    return parseResponseText(response.text);
  }
}

export function createGeminiWordGenerator(options: { apiKey: string; model: string }): GeminiWordGenerator {
  return new GeminiWordGenerator({ models: new GoogleGenAI({ apiKey: options.apiKey }).models, model: options.model });
}
