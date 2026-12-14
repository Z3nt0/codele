import { ENABLE_FIVE_LETTER_WORDS } from "./enable-five-letter-words.ts";

const EXTRA_WORDS = ["ADMIN", "CYBER", "EMAIL", "EMOJI", "INBOX", "LOGIN", "QUBIT", "TUPLE", "VOXEL"] as const;

export const ALLOWED_GUESSES: ReadonlySet<string> = new Set([
  ...ENABLE_FIVE_LETTER_WORDS.split(/\s+/).filter((word) => word.length > 0),
  ...EXTRA_WORDS,
]);

export type GuessCheck = "accepted" | "too-short" | "not-in-word-list";

export function checkGuess(guess: string, answer: string, allowed: ReadonlySet<string> = ALLOWED_GUESSES): GuessCheck {
  if (guess.length < answer.length) return "too-short";
  if (guess === answer || allowed.has(guess)) return "accepted";
  return "not-in-word-list";
}
