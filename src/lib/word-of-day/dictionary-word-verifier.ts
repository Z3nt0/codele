import type { WordVerifier } from "./candidate.ts";

const DICTIONARY_ENTRY_URL = "https://api.dictionaryapi.dev/api/v2/entries/en/";
const LOOKUP_TIMEOUT_MS = 5_000;

export class DictionaryUnavailableError extends Error {
  constructor(word: string, cause: unknown) {
    super(`Dictionary lookup for "${word}" failed.`, { cause });
    this.name = "DictionaryUnavailableError";
  }
}

export class DictionaryWordVerifier implements WordVerifier {
  private readonly fetch: typeof fetch;

  constructor(options: { fetch?: typeof fetch } = {}) {
    this.fetch = options.fetch ?? globalThis.fetch.bind(globalThis);
  }

  async isRealWord(word: string): Promise<boolean> {
    let response: Response;
    try {
      response = await this.fetch(`${DICTIONARY_ENTRY_URL}${encodeURIComponent(word.toLowerCase())}`, {
        signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
      });
    } catch (error) {
      throw new DictionaryUnavailableError(word, error);
    }
    if (response.status === 404) {
      return false;
    }
    if (!response.ok) {
      throw new DictionaryUnavailableError(word, `HTTP ${response.status}`);
    }
    return true;
  }
}
