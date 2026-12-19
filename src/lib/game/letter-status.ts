export type LetterStatus = "correct" | "present" | "absent";

const STATUS_RANK: Readonly<Record<LetterStatus, number>> = {
  absent: 0,
  present: 1,
  correct: 2,
};

export function evaluateGuess(guess: string, answer: string): LetterStatus[] {
  const letters = guess.split("");
  const unmatched = new Map<string, number>();
  letters.forEach((letter, index) => {
    const answerLetter = answer[index];
    if (letter !== answerLetter) {
      unmatched.set(answerLetter, (unmatched.get(answerLetter) ?? 0) + 1);
    }
  });

  return letters.map((letter, index) => {
    if (letter === answer[index]) return "correct";
    const remaining = unmatched.get(letter) ?? 0;
    if (remaining === 0) return "absent";
    unmatched.set(letter, remaining - 1);
    return "present";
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
