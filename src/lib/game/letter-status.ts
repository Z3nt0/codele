export type LetterStatus = "correct" | "present" | "absent";

const STATUS_RANK: Readonly<Record<LetterStatus, number>> = {
  absent: 0,
  present: 1,
  correct: 2,
};

export function evaluateGuess(guess: string, answer: string): LetterStatus[] {
  return guess.split("").map((letter, index) => {
    if (letter === answer[index]) return "correct";
    if (answer.includes(letter)) return "present";
    return "absent";
  });
}

export function keyboardStatuses(
  submittedGuesses: readonly string[],
  answer: string,
): Partial<Record<string, LetterStatus>> {
  const statuses: Partial<Record<string, LetterStatus>> = {};
  for (const guess of submittedGuesses) {
    evaluateGuess(guess, answer).forEach((status, index) => {
      const letter = guess[index];
      const current = statuses[letter];
      if (current === undefined || STATUS_RANK[status] > STATUS_RANK[current]) {
        statuses[letter] = status;
      }
    });
  }
  return statuses;
}
