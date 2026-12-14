"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { Board, celebrationMs, revealMs, type BoardRow, type RowShake } from "@/components/Board";
import { Keyboard, type KeyPress } from "@/components/Keyboard";
import { HintReveal } from "@/components/HintReveal";
import { fadeUp, staggerChildren, swap } from "@/components/motion-variants";
import { GameResultDialog } from "@/components/GameResultDialog";
import { AuthDialog, type AuthMode } from "@/components/AuthModal";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";
import {
  MAX_GUESSES,
  boardResult,
  type DayBoard,
  type GameStatus,
  type RecordedGame,
} from "@/lib/game/game-result";
import { checkGuess, type GuessCheck } from "@/lib/game/guess-check";
import { keyboardCommand } from "@/lib/game/keyboard-command";
import { evaluateGuess, keyboardStatuses } from "@/lib/game/letter-status";
import {
  canDeliver,
  clearPendingResult,
  newerBoard,
  readBoard,
  readPendingResult,
  restoreAccountGame,
  restoreBoard,
  resultDelivery,
  writeBoard,
  writePendingResult,
  type PendingResult,
  type RestoredBoard,
  type ResultDelivery,
  type ResultOwner,
  type StorageAccess,
} from "@/lib/game/saved-game";
import type { WordOfDay } from "@/lib/word-of-day/word-of-day-contract";

const WORD_LENGTH = 5;

const REJECTION_MESSAGES: Record<Exclude<GuessCheck, "accepted">, string> = {
  "too-short": "Not enough letters",
  "not-in-word-list": "Not in word list",
};

const PAGE_ENTRANCE = staggerChildren(0.08);

type OpenDialog = "none" | "result" | "auth";

const browserStorage: StorageAccess = () => window.localStorage;

interface GameProps {
  wordData: WordOfDay;
  recorded: RecordedGame | null;
  githubEnabled: boolean;
}

function focusOwnsKeys(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.closest("input, textarea, select, [role=dialog], [role=menu]") !== null;
}

async function sendGameResult(board: DayBoard): Promise<ResultDelivery> {
  try {
    const response = await fetch("/api/game-result", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(board),
    });
    if (!response.ok && response.status !== 401 && response.status !== 409) {
      console.error(`Failed to save game result: HTTP ${response.status}`);
    }
    return resultDelivery(response.status);
  } catch (error) {
    console.error("Error saving game result:", error);
    return { kind: "keep-pending" };
  }
}

function ownerFor(userId: string | null): ResultOwner {
  return userId ? { kind: "account", userId } : { kind: "guest" };
}

function padGuesses(submitted: readonly string[]): string[] {
  return Array.from({ length: MAX_GUESSES }, (_, index) => submitted[index] ?? "");
}

function formatDayKey(dayKey: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${dayKey}T00:00:00Z`));
}

export function Game({ wordData, recorded, githubEnabled }: GameProps) {
  const [restored] = useState(() =>
    restoreAccountGame(
      restoreBoard(readBoard(browserStorage), wordData.date, wordData.word),
      recorded,
      wordData.date,
      wordData.word,
    ),
  );
  const [guesses, setGuesses] = useState<string[]>(() => padGuesses(restored.guesses));
  const [currentGuessIndex, setCurrentGuessIndex] = useState(restored.guesses.length);
  const [gameStatus, setGameStatus] = useState<GameStatus>(restored.status);
  const [finalGuessCount, setFinalGuessCount] = useState(restored.guessCount);
  const [celebrates, setCelebrates] = useState(false);
  const [pending, setPending] = useState<PendingResult | null>(() => readPendingResult(browserStorage));
  const [dialog, setDialog] = useState<OpenDialog>("none");
  const [resultSeen, setResultSeen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("register");
  const [deliveryRound, setDeliveryRound] = useState(0);
  const [shake, setShake] = useState<RowShake | null>(null);
  const [revealedCount, setRevealedCount] = useState(0);
  const [pressed, setPressed] = useState<KeyPress | null>(null);
  const reduceMotion = useReducedMotion();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const userId = session?.user.id ?? null;
  const isGuest = !sessionPending && !session;
  const viewResultRef = useRef<HTMLButtonElement>(null);
  const deliveringRef = useRef(false);
  const redeliverRef = useRef(false);

  const openResult = () => {
    setResultSeen(true);
    setDialog("result");
  };

  useEffect(() => {
    if (gameStatus === "playing" || resultSeen) return;
    const delay = reduceMotion ? 0 : revealMs(WORD_LENGTH) + (celebrates ? celebrationMs(WORD_LENGTH) : 0);
    const timer = window.setTimeout(() => {
      setResultSeen(true);
      setDialog("result");
    }, delay);
    return () => window.clearTimeout(timer);
  }, [gameStatus, celebrates, resultSeen, reduceMotion]);

  useEffect(() => {
    if (!userId || !pending || !canDeliver(pending, userId)) return;
    if (deliveringRef.current) {
      redeliverRef.current = true;
      return;
    }
    deliveringRef.current = true;
    void sendGameResult(pending.board).then((delivery) => {
      deliveringRef.current = false;
      if (delivery.kind !== "keep-pending") {
        clearPendingResult(browserStorage, pending);
        setPending((current) => (current === pending ? null : current));
        if (delivery.kind === "saved" && pending.owner.kind === "guest") toast("Result saved to your account.");
      }
      if (redeliverRef.current) {
        redeliverRef.current = false;
        setDeliveryRound((round) => round + 1);
      }
    });
  }, [userId, pending, deliveryRound]);

  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode);
    setDialog("auth");
  };

  const adoptBoard = (board: RestoredBoard) => {
    setGuesses(padGuesses(board.guesses));
    setCurrentGuessIndex(board.guesses.length);
    setGameStatus(board.status);
    setFinalGuessCount(board.guessCount);
    setPending(readPendingResult(browserStorage));
    toast("Progress updated from another tab.", { duration: 1600 });
  };

  const submitGuess = (guess: string) => {
    const ahead = newerBoard(readBoard(browserStorage), wordData.date, wordData.word, currentGuessIndex);
    if (ahead) {
      adoptBoard(ahead);
      return;
    }
    const board: DayBoard = { date: wordData.date, guesses: [...guesses.slice(0, currentGuessIndex), guess] };
    writeBoard(browserStorage, board);
    setCurrentGuessIndex(board.guesses.length);
    const result = boardResult(board, wordData.word);
    if (!result) return;
    const finished: PendingResult = { board, owner: ownerFor(userId) };
    writePendingResult(browserStorage, finished);
    setPending(finished);
    setFinalGuessCount(result.guesses);
    setGameStatus(result.won ? "won" : "lost");
    setCelebrates(result.won);
  };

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
      submitGuess(guess);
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
  const guestResultUnsaved =
    isGuest && pending?.owner.kind === "guest" && pending.board.date === wordData.date;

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
                <Button ref={viewResultRef} variant="secondary" size="sm" onClick={openResult}>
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
        celebrateRow={celebrates ? currentGuessIndex - 1 : null}
      />

      <motion.div variants={fadeUp} className="mt-auto w-full pt-6">
        <Keyboard onKeyClick={handleKeyClick} letterStatuses={letterStatuses} pressed={pressed} disabled={isOver} />
      </motion.div>

      {isOver && (
        <GameResultDialog
          isOpen={dialog === "result"}
          onClose={() => setDialog("none")}
          outcome={gameStatus}
          guessCount={finalGuessCount}
          maxGuesses={MAX_GUESSES}
          word={wordData.word}
          definition={wordData.definition}
          funFact={wordData.funFact}
          onSaveProgress={guestResultUnsaved ? openAuth : undefined}
        />
      )}

      <AuthDialog
        open={dialog === "auth"}
        onOpenChange={(open) => setDialog(open ? "auth" : "none")}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          viewResultRef.current?.focus();
        }}
        githubEnabled={githubEnabled}
        initialMode={authMode}
        description="Create an account to save today's result and keep your streak."
      />
    </motion.div>
  );
}
