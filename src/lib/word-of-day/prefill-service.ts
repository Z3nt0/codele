import { screenCandidates } from "./candidate.ts";
import type { ParsedCandidates, Rejection, WordCandidate, WordGenerator, WordVerifier } from "./candidate.ts";
import { addDays, manilaDayKey } from "./day-key.ts";
import type { WordOfDayStore } from "./word-of-day-service.ts";

const MAX_CANDIDATES_PER_RUN = 20;

export interface PrefillReport {
  readonly assigned: readonly { readonly dayKey: string; readonly word: string }[];
  readonly alreadyAssigned: readonly string[];
  readonly unfilled: readonly string[];
  readonly rejected: readonly Rejection[];
  readonly generatorError: string | null;
}

export type PublicPrefillReport = Omit<PrefillReport, "generatorError"> & { readonly generatorFailed: boolean };

export function toPublicPrefillReport(report: PrefillReport): PublicPrefillReport {
  const { generatorError, ...rest } = report;
  return { ...rest, generatorFailed: generatorError !== null };
}

type DayOutcome = { kind: "assigned"; word: string } | { kind: "taken" } | { kind: "unfilled" };

async function verify(candidate: WordCandidate, verifier: WordVerifier): Promise<Rejection | null> {
  try {
    return (await verifier.isRealWord(candidate.word)) ? null : { word: candidate.word, reason: "not-in-dictionary" };
  } catch {
    return { word: candidate.word, reason: "dictionary-unavailable" };
  }
}

async function assignFromQueue(
  dayKey: string,
  queue: WordCandidate[],
  options: { store: WordOfDayStore; verifier: WordVerifier; source: string; rejected: Rejection[] },
): Promise<DayOutcome> {
  for (let candidate = queue.shift(); candidate; candidate = queue.shift()) {
    const rejection = await verify(candidate, options.verifier);
    if (rejection) {
      options.rejected.push(rejection);
      continue;
    }
    const result = await options.store.create(dayKey, { ...candidate, source: options.source });
    if (result.kind === "created") {
      return { kind: "assigned", word: candidate.word };
    }
    if (await options.store.findByDay(dayKey)) {
      queue.unshift(candidate);
      return { kind: "taken" };
    }
  }
  return { kind: "unfilled" };
}

export async function prefillUpcomingDays(options: {
  now: Date;
  days: number;
  store: WordOfDayStore;
  generator: WordGenerator;
  verifier: WordVerifier;
  reservedWords: readonly string[];
}): Promise<PrefillReport> {
  const { store, generator, verifier } = options;
  const today = manilaDayKey(options.now);
  const dayKeys = Array.from({ length: options.days }, (_, offset) => addDays(today, offset));
  const existing = await Promise.all(dayKeys.map((dayKey) => store.findByDay(dayKey)));

  const alreadyAssigned = dayKeys.filter((_, index) => existing[index] !== null);
  const missing = dayKeys.filter((_, index) => existing[index] === null);
  if (missing.length === 0) {
    return { assigned: [], alreadyAssigned, unfilled: [], rejected: [], generatorError: null };
  }

  const usedWords = await store.listUsedWords();
  const reservedWords = new Set(options.reservedWords);

  let parsed: ParsedCandidates;
  try {
    parsed = await generator.generate({
      count: Math.min(MAX_CANDIDATES_PER_RUN, missing.length * 2 + 2),
      excludedWords: [...new Set([...usedWords, ...reservedWords])],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { assigned: [], alreadyAssigned, unfilled: missing, rejected: [], generatorError: message };
  }

  const screened = screenCandidates(parsed.candidates, { usedWords, reservedWords });
  const rejected: Rejection[] = [...parsed.malformed, ...screened.rejected];
  const queue = [...screened.accepted];
  const assigned: { dayKey: string; word: string }[] = [];
  const unfilled: string[] = [];

  for (const dayKey of missing) {
    const outcome = await assignFromQueue(dayKey, queue, { store, verifier, source: generator.source, rejected });
    if (outcome.kind === "assigned") {
      assigned.push({ dayKey, word: outcome.word });
    } else if (outcome.kind === "taken") {
      alreadyAssigned.push(dayKey);
    } else {
      unfilled.push(dayKey);
    }
  }

  return { assigned, alreadyAssigned, unfilled, rejected, generatorError: null };
}
