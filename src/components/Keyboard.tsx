"use client";

import { useEffect } from "react";
import { Delete } from "lucide-react";
import { motion, useAnimate } from "motion/react";
import type { LetterStatus } from "@/lib/game/letter-status";
import { cn } from "@/lib/utils";

export interface KeyPress {
  key: string;
  nonce: number;
}

interface KeyboardProps {
  onKeyClick: (key: string) => void;
  letterStatuses: Partial<Record<string, LetterStatus>>;
  pressed: KeyPress | null;
  disabled?: boolean;
}

interface KeyButtonProps {
  keyName: string;
  status: LetterStatus | undefined;
  pressedNonce: number | null;
  disabled: boolean;
  onKeyClick: (key: string) => void;
}

const KEYBOARD_LAYOUT = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "DEL"],
] as const;

const STATUS_CLASSES: Readonly<Record<LetterStatus, string>> = {
  correct: "bg-correct text-correct-foreground",
  present: "bg-present text-present-foreground",
  absent: "bg-absent text-absent-foreground",
};

function KeyButton({ keyName, status, pressedNonce, disabled, onKeyClick }: KeyButtonProps) {
  const [scope, animate] = useAnimate<HTMLButtonElement>();
  const isAction = keyName === "ENTER" || keyName === "DEL";

  useEffect(() => {
    if (pressedNonce === null) return;
    void animate(scope.current, { scale: [1, 0.9, 1] }, { duration: 0.18, ease: "easeOut" });
  }, [pressedNonce, animate, scope]);

  return (
    <motion.button
      ref={scope}
      type="button"
      disabled={disabled}
      onClick={() => onKeyClick(keyName)}
      whileTap={disabled ? undefined : { scale: 0.92 }}
      transition={{ type: "spring", stiffness: 700, damping: 30 }}
      aria-label={keyName === "DEL" ? "Delete" : keyName === "ENTER" ? "Enter" : keyName}
      className={cn(
        "flex h-14 min-w-0 items-center justify-center rounded-lg text-[15px] font-semibold transition-colors duration-300 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60",
        isAction ? "flex-[1.5] text-xs tracking-wide" : "flex-1",
        status ? STATUS_CLASSES[status] : "bg-key text-key-foreground hover:brightness-95 dark:hover:brightness-110",
      )}
    >
      {keyName === "DEL" ? <Delete className="size-5" aria-hidden="true" /> : keyName === "ENTER" ? "Enter" : keyName}
    </motion.button>
  );
}

export function Keyboard({ onKeyClick, letterStatuses, pressed, disabled = false }: KeyboardProps) {
  return (
    <div className="flex w-full flex-col gap-1.5 select-none" aria-label="Keyboard">
      {KEYBOARD_LAYOUT.map((row, rowIndex) => (
        <div key={rowIndex} className="flex justify-center gap-1.5">
          {rowIndex === 1 && <div className="flex-[0.5]" aria-hidden="true" />}
          {row.map((key) => (
            <KeyButton
              key={key}
              keyName={key}
              status={letterStatuses[key]}
              pressedNonce={pressed?.key === key ? pressed.nonce : null}
              disabled={disabled}
              onKeyClick={onKeyClick}
            />
          ))}
          {rowIndex === 1 && <div className="flex-[0.5]" aria-hidden="true" />}
        </div>
      ))}
    </div>
  );
}
