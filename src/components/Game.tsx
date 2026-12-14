"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { Board, celebrationMs, revealMs, type BoardRow, type RowShake } from "@/components/Board";
import { Keyboard, type KeyPress } from "@/components/Keyboard";
import { HintReveal } from "@/components/HintReveal";
import { fadeUp, staggerChildren, swap } from "@/components/motion-variants";
import { GameResultDialog } from "@/components/GameResultDialog";
import { Button } from "@/components/ui/button";
import { checkGuess, type GuessCheck } from "@/lib/game/guess-check";
import { keyboardCommand } from "@/lib/game/keyboard-command";
import { evaluateGuess, keyboardStatuses } from "@/lib/game/letter-status";
import type { WordOfDay } from "@/lib/word-of-day/word-of-day-contract";

const WORD_LENGTH = 5;
const MAX_GUESSES = 6;

const REJECTION_MESSAGES: Record<Exclude<GuessCheck, "accepted">, string> = {
  "too-short": "Not enough letters",
  "not-in-word-list": "Not in word list",
};

const PAGE_ENTRANCE = staggerChildren(0.08);

interface GameProps {
  wordData: WordOfDay;
}

function focusOwnsKeys(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.closest("input, textarea, select, [role=dialog], [role=menu]") !== null;
}

interface GameResultSubmission {
  readonly date: string;
  readonly won: boolean;
  readonly guesses: number;
}

async function saveGameResult(submission: GameResultSubmission): Promise<void> {
  try {
    const response = await fetch("/api/game-result", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(submission),
    });
    if (response.status === 401) return;
    if (!response.ok) throw new Error(`Failed to save game result: HTTP ${response.status}`);
  } catch (error) {
    console.error("Error saving game result:", error);
  }
}

function formatDayKey(dayKey: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${dayKey}T00:00:00Z`));
}

export function Game({ wordData }: GameProps) {
  const [guesses, setGuesses] = useState<string[]>(Array(MAX_GUESSES).fill(""));
  const [currentGuessIndex, setCurrentGuessIndex] = useState(0);
  const [gameStatus, setGameStatus] = useState<"playing" | "won" | "lost">("playing");
  const [showResult, setShowResult] = useState(false);
  const [shake, setShake] = useState<RowShake | null>(null);
  const [revealedCount, setRevealedCount] = useState(0);
  const [pressed, setPressed] = useState<KeyPress | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (gameStatus === "playing") return;
    const delay = reduceMotion ? 0 : revealMs(WORD_LENGTH) + (gameStatus === "won" ? celebrationMs(WORD_LENGTH) : 0);
    const timer = window.setTimeout(() => setShowResult(true), delay);
    return () => window.clearTimeout(timer);
  }, [gameStatus, reduceMotion]);

  useEffect(() => {
    if (currentGuessIndex === revealedCount) return;
    const timer = window.setTimeout(() => setRevealedCount(currentGuessIndex), reduceMotion ? 0 : revealMs(WORD_LENGTH));
    return () => window.clearTimeout(timer);
  }, [currentGuessIndex, revealedCount, reduceMotion]);

  const rows: BoardRow[] = guesses.map((guess, rowIndex) => ({
    letters: guess,
    statuses: rowIndex < currentGuessIndex ? evaluateGuess(guess, wordData.word) : null,
  }));

  const letterStatuses = keyboardStatuses(guesses.slice(0, revealedCount), wordData.word);

  const handleKeyClick = (key: string) => {
    if (gameStatus !== "playing") return;

    if (key === "ENTER") {
      const guess = guesses[currentGuessIndex].toUpperCase();
      const check = checkGuess(guess, wordData.word);
      if (check !== "accepted") {
        setShake((prev) => ({ row: currentGuessIndex, nonce: (prev?.nonce ?? 0) + 1 }));
        toast(REJECTION_MESSAGES[check], { duration: 1200 });
        return;
      }
      const guessCount = currentGuessIndex + 1;
      if (guess === wordData.word) {
        setGameStatus("won");
        void saveGameResult({ date: wordData.date, won: true, guesses: guessCount });
      } else if (guessCount === MAX_GUESSES) {
        setGameStatus("lost");
        void saveGameResult({ date: wordData.date, won: false, guesses: guessCount });
      }
      setCurrentGuessIndex((prev) => prev + 1);
    } else if (key === "DEL") {
      setGuesses((prev) => {
        const newGuesses = [...prev];
        newGuesses[currentGuessIndex] = newGuesses[currentGuessIndex].slice(0, -1);
        return newGuesses;
      });
    } else if (key.length === 1 && guesses[currentGuessIndex].length < WORD_LENGTH) {
      setGuesses((prev) => {
        const newGuesses = [...prev];
        newGuesses[currentGuessIndex] += key.toUpperCase();
        return newGuesses;
      });
    }
  };

  const isOver = gameStatus !== "playing";

  const physicalKeyRef = useRef<(event: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    physicalKeyRef.current = (event: KeyboardEvent) => {
      if (isOver) return;
      const command = keyboardCommand({
        key: event.key,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        isComposing: event.isComposing,
        repeat: event.repeat,
        focusOwnsKeys: focusOwnsKeys(event.target),
      });
      if (!command) return;
      event.preventDefault();
      setPressed((prev) => ({ key: command, nonce: (prev?.nonce ?? 0) + 1 }));
      handleKeyClick(command);
    };
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => physicalKeyRef.current(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={PAGE_ENTRANCE}
      className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center px-3 pt-6 pb-4 sm:pt-10"
    >
      <motion.div variants={fadeUp} className="mb-5 flex flex-col items-center gap-3 text-center sm:mb-7">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {formatDayKey(wordData.date)}
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Today&apos;s word</h1>
        <div className="flex min-h-8 items-center">
          <AnimatePresence mode="wait" initial={false}>
            {isOver ? (
              <motion.div key="result" variants={swap} initial="hidden" animate="visible" exit="exit">
                <Button variant="secondary" size="sm" onClick={() => setShowResult(true)}>
                  View result
                </Button>
              </motion.div>
            ) : wordData.hint ? (
              <motion.div key="hint" variants={swap} initial="hidden" animate="visible" exit="exit">
                <HintReveal key={wordData.date} hint={wordData.hint} />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </motion.div>

      <Board
        rows={rows}
        wordLength={WORD_LENGTH}
        shake={shake}
        celebrateRow={gameStatus === "won" ? currentGuessIndex - 1 : null}
      />

      <motion.div variants={fadeUp} className="mt-auto w-full pt-6">
        <Keyboard onKeyClick={handleKeyClick} letterStatuses={letterStatuses} pressed={pressed} disabled={isOver} />
      </motion.div>

      {isOver && (
        <GameResultDialog
          isOpen={showResult}
          onClose={() => setShowResult(false)}
          outcome={gameStatus}
          guessCount={currentGuessIndex}
          maxGuesses={MAX_GUESSES}
          word={wordData.word}
          definition={wordData.definition}
          funFact={wordData.funFact}
        />
      )}
    </motion.div>
  );
}
