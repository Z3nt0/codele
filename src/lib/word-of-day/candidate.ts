const WORD_PATTERN = /^[A-Z]{5}$/;
const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/;
const UNKNOWN_WORD = "(unknown)";
const TEXT_LIMITS = { definition: 240, hint: 160, funFact: 280 } as const;

export interface WordCandidate {
  readonly word: string;
  readonly definition: string;
  readonly hint: string;
  readonly funFact: string;
}

export interface GenerationRequest {
  readonly count: number;
  readonly excludedWords: readonly string[];
}

export interface WordGenerator {
  readonly source: string;
  generate(request: GenerationRequest): Promise<ParsedCandidates>;
}

export interface WordVerifier {
  isRealWord(word: string): Promise<boolean>;
}

export type RejectionReason =
  | "malformed"
  | "invalid-characters"
  | "not-in-dictionary"
  | "dictionary-unavailable"
  | "not-five-letters"
  | "already-used"
  | "reserved"
  | "duplicate"
  | "missing-text"
  | "text-too-long"
  | "hint-reveals-word";

export interface Rejection {
  readonly word: string;
  readonly reason: RejectionReason;
}

export class CandidateParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CandidateParseError";
  }
}

export interface ParsedCandidates {
  readonly candidates: readonly WordCandidate[];
  readonly malformed: readonly Rejection[];
}

function parseCandidate(item: unknown): WordCandidate | Rejection {
  if (typeof item !== "object" || item === null) {
    return { word: UNKNOWN_WORD, reason: "malformed" };
  }
  const { word, definition, hint, funFact } = item as Record<string, unknown>;
  if (typeof word !== "string" || typeof definition !== "string" || typeof hint !== "string" || typeof funFact !== "string") {
    return { word: typeof word === "string" ? word.trim().toUpperCase() : UNKNOWN_WORD, reason: "malformed" };
  }
  return { word: word.trim().toUpperCase(), definition: definition.trim(), hint: hint.trim(), funFact: funFact.trim() };
}

export function parseCandidates(value: unknown): ParsedCandidates {
  if (typeof value !== "object" || value === null || !Array.isArray((value as { candidates?: unknown }).candidates)) {
    throw new CandidateParseError("Expected an object with a candidates array.");
  }
  const candidates: WordCandidate[] = [];
  const malformed: Rejection[] = [];
  for (const item of (value as { candidates: unknown[] }).candidates) {
    const parsed = parseCandidate(item);
    if ("reason" in parsed) {
      malformed.push(parsed);
    } else {
      candidates.push(parsed);
    }
  }
  return { candidates, malformed };
}

function rejectionFor(
  candidate: WordCandidate,
  context: { usedWords: ReadonlySet<string>; reservedWords: ReadonlySet<string>; acceptedWords: ReadonlySet<string> },
): RejectionReason | null {
  if (!WORD_PATTERN.test(candidate.word)) return "not-five-letters";
  if (context.usedWords.has(candidate.word)) return "already-used";
  if (context.reservedWords.has(candidate.word)) return "reserved";
  if (context.acceptedWords.has(candidate.word)) return "duplicate";
  for (const field of ["definition", "hint", "funFact"] as const) {
    if (candidate[field].length === 0) return "missing-text";
    if (candidate[field].length > TEXT_LIMITS[field]) return "text-too-long";
    if (CONTROL_CHARACTERS.test(candidate[field])) return "invalid-characters";
  }
  if (candidate.hint.toUpperCase().includes(candidate.word)) return "hint-reveals-word";
  return null;
}

export function screenCandidates(
  candidates: readonly WordCandidate[],
  context: { usedWords: ReadonlySet<string>; reservedWords: ReadonlySet<string> },
): { accepted: WordCandidate[]; rejected: Rejection[] } {
  const accepted: WordCandidate[] = [];
  const rejected: Rejection[] = [];
  const acceptedWords = new Set<string>();
  for (const candidate of candidates) {
    const reason = rejectionFor(candidate, { ...context, acceptedWords });
    if (reason) {
      rejected.push({ word: candidate.word, reason });
    } else {
      accepted.push(candidate);
      acceptedWords.add(candidate.word);
    }
  }
  return { accepted, rejected };
}
