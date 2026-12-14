import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Confetti } from "@/components/Confetti";
import type { AuthMode } from "@/components/AuthModal";
import { cn } from "@/lib/utils";

export type GameOutcome = "won" | "lost";

interface GameResultDialogProps {
  isOpen: boolean;
  onClose: () => void;
  outcome: GameOutcome;
  guessCount: number;
  maxGuesses: number;
  word: string;
  definition: string;
  funFact: string | null;
  onSaveProgress?: (mode: AuthMode) => void;
}

export function GameResultDialog({
  isOpen,
  onClose,
  outcome,
  guessCount,
  maxGuesses,
  word,
  definition,
  funFact,
  onSaveProgress,
}: GameResultDialogProps) {
  const won = outcome === "won";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto p-8 sm:max-w-[420px]">
        <DialogHeader className="items-center gap-2 text-center sm:text-center">
          <DialogTitle className="font-display text-3xl font-semibold tracking-tight">
            {won ? "Solved." : "So close."}
          </DialogTitle>
          <DialogDescription>
            {won
              ? `You got it in ${guessCount} of ${maxGuesses}.`
              : "Today's word was"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center gap-1.5" aria-label={`The word was ${word}`}>
          {word.split("").map((letter, index) => (
            <span
              key={index}
              className={cn(
                "flex size-11 items-center justify-center rounded-lg text-xl font-bold",
                won ? "bg-correct text-correct-foreground" : "bg-primary text-primary-foreground",
              )}
            >
              {letter}
            </span>
          ))}
        </div>

        <div className="grid gap-3 text-center">
          <p className="text-[15px] leading-relaxed text-foreground">{definition}</p>
          {funFact && (
            <p className="rounded-2xl bg-secondary px-4 py-3 text-sm leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">Fun fact</span> · {funFact}
            </p>
          )}
        </div>

        {onSaveProgress ? (
          <div className="grid gap-3 rounded-2xl border border-border p-4 text-center">
            <div className="grid gap-1">
              <p className="text-sm font-medium text-foreground">Save your progress</p>
              <p className="text-sm text-muted-foreground">
                Create a free account to keep this result and start your streak.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button onClick={() => onSaveProgress("register")}>Create account</Button>
              <Button variant="outline" onClick={() => onSaveProgress("login")}>
                Sign in
              </Button>
            </div>
          </div>
        ) : null}

        <p className="text-center text-xs text-muted-foreground">Come back tomorrow for a new word.</p>

        <DialogClose asChild>
          <Button size="lg" variant={onSaveProgress ? "ghost" : "default"} className="w-full">
            Done
          </Button>
        </DialogClose>

        {won && <Confetti />}
      </DialogContent>
    </Dialog>
  );
}
