"use client";

import { useEffect } from "react";
import { motion, useAnimate, type TargetAndTransition, type Transition } from "motion/react";
import { fadeUp, staggerChildren } from "@/components/motion-variants";
import type { LetterStatus } from "@/lib/game/letter-status";
import { cn } from "@/lib/utils";

export interface BoardRow {
  letters: string;
  statuses: readonly LetterStatus[] | null;
}

export interface RowShake {
  row: number;
  nonce: number;
}

interface BoardProps {
  rows: readonly BoardRow[];
  wordLength: number;
  shake: RowShake | null;
  celebrateRow: number | null;
}

interface RowProps {
  row: BoardRow;
  wordLength: number;
  shakeNonce: number | null;
  celebrate: boolean;
}

const FLIP_SECONDS = 0.35;
const FLIP_STAGGER_SECONDS = 0.12;
const HOP_SECONDS = 0.45;
const HOP_STAGGER_SECONDS = 0.08;

function revealSeconds(wordLength: number): number {
  return (wordLength - 1) * FLIP_STAGGER_SECONDS + FLIP_SECONDS;
}

export function revealMs(wordLength: number): number {
  return Math.round(revealSeconds(wordLength) * 1000);
}

export function celebrationMs(wordLength: number): number {
  return Math.round(((wordLength - 1) * HOP_STAGGER_SECONDS + HOP_SECONDS) * 1000);
}

const STATUS_CLASSES: Readonly<Record<LetterStatus, string>> = {
  correct: "border-transparent bg-correct text-correct-foreground",
  present: "border-transparent bg-present text-present-foreground",
  absent: "border-transparent bg-absent text-absent-foreground",
};

const HOP_TARGET: TargetAndTransition = { rotateX: 0, y: [0, -18, 0] };
const FLIP_TARGET: TargetAndTransition = { rotateX: 0 };
const TYPED_TARGET: TargetAndTransition = { scale: 1 };

function tileTarget(status: LetterStatus | undefined, celebrate: boolean): TargetAndTransition {
  if (!status) return TYPED_TARGET;
  return celebrate ? HOP_TARGET : FLIP_TARGET;
}

function tileTransition(status: LetterStatus | undefined, letterIndex: number, wordLength: number): Transition {
  if (!status) return { type: "spring", stiffness: 500, damping: 22 };
  return {
    duration: FLIP_SECONDS,
    ease: [0.22, 1, 0.36, 1],
    delay: letterIndex * FLIP_STAGGER_SECONDS,
    y: {
      duration: HOP_SECONDS,
      ease: "easeOut",
      delay: revealSeconds(wordLength) + letterIndex * HOP_STAGGER_SECONDS,
    },
  };
}

function Row({ row, wordLength, shakeNonce, celebrate }: RowProps) {
  const [scope, animate] = useAnimate<HTMLDivElement>();

  useEffect(() => {
    if (shakeNonce === null) return;
    void animate(scope.current, { x: [0, -8, 8, -6, 6, -3, 3, 0] }, { duration: 0.4 });
  }, [shakeNonce, animate, scope]);

  return (
    <motion.div ref={scope} role="row" variants={fadeUp} className="grid grid-cols-5 gap-1.5">
      {Array.from({ length: wordLength }, (_, letterIndex) => {
        const letter = row.letters[letterIndex] ?? "";
        const status = row.statuses?.[letterIndex];
        return (
          <motion.div
            key={`${letterIndex}-${letter}-${status ?? "pending"}`}
            role="gridcell"
            aria-label={letter ? `${letter}${status ? `, ${status}` : ""}` : "empty"}
            className={cn(
              "flex size-14 items-center justify-center rounded-xl border-2 font-display text-[1.75rem] font-bold uppercase sm:size-16 sm:text-3xl",
              status
                ? STATUS_CLASSES[status]
                : letter
                  ? "border-tile-border-filled text-foreground"
                  : "border-tile-border text-foreground",
            )}
            initial={status ? { rotateX: -90 } : letter ? { scale: 0.88 } : false}
            animate={tileTarget(status, celebrate)}
            transition={tileTransition(status, letterIndex, wordLength)}
          >
            {letter}
          </motion.div>
        );
      })}
    </motion.div>
  );
}

const ROWS_ENTRANCE = staggerChildren(0.045);

export function Board({ rows, wordLength, shake, celebrateRow }: BoardProps) {
  return (
    <motion.div variants={ROWS_ENTRANCE} className="grid gap-1.5" role="grid" aria-label="Guesses">
      {rows.map((row, rowIndex) => (
        <Row
          key={rowIndex}
          row={row}
          wordLength={wordLength}
          shakeNonce={shake?.row === rowIndex ? shake.nonce : null}
          celebrate={celebrateRow === rowIndex}
        />
      ))}
    </motion.div>
  );
}
